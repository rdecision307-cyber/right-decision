import ipaddress
from typing import Optional
from app.twin import append_history
from app.feasibility import FeasibilityReport, FinancialInputs, calculate_feasibility
"""FastAPI application entrypoint for RIGHT DECISION."""

import time
from collections import OrderedDict, deque
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from .ai import MultiAgentAnalysisResponse, ProviderStatus, orchestrate_decision_agents, provider_status
from .auth import (
    AuthResponse,
    UserLogin,
    UserPublic,
    UserRegister,
    authenticate_user,
    get_user_by_token,
    register_user,
    revoke_session,
)
from .config import settings
from .decisions import (
    DecisionComparisonUpdate,
    DecisionCreate,
    DecisionList,
    DecisionRecord,
    DecisionScoring,
    DecisionStatusUpdate,
    DecisionUpdate,
    create_decision,
    delete_decision,
    get_decision,
    initialize_database,
    list_decisions,
    save_comparison,
    save_twin,
    score_comparison,
    update_decision,
    update_decision_status,
)
from .intelligence import (
    DecisionIntelligenceReport,
    SimulationRequest,
    SimulationResult,
    analyze_decision,
    simulate_comparison,
)
from .location import LocationComparisonReport, analyze_locations
from .twin import DecisionTwinUpdate, SavedScenario


class RootResponse(BaseModel):
    """Basic project information returned by the root endpoint."""

    name: str
    description: str
    version: str
    docs_url: str


class HealthResponse(BaseModel):
    """Service health status payload."""

    status: str


class ScenarioCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    weight_overrides: dict[str, int] = Field(default_factory=dict)
    notes: str = Field(default="", max_length=500)


class LocationAnalyzeRequest(BaseModel):
    reference_lat: float | None = Field(default=None, ge=-90, le=90)
    reference_lon: float | None = Field(default=None, ge=-180, le=180)


class DecisionMemorySummary(BaseModel):
    total_decisions: int
    decisions_with_outcomes: int
    outcome_breakdown: dict[str, int]
    recent_lessons: list[str]


def _extract_token(request: Request) -> str:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    return request.cookies.get("rd_session", "").strip()


def _deterministic_verdict(profit: float, gap: float, startup: float, breakeven_months: float | None) -> str:
    """GO / REVISE / HIGH_RISK, mirroring the frontend rules exactly."""
    if profit <= 0 or gap < -0.25 * startup:
        return "HIGH_RISK"
    if gap < 0 or (breakeven_months is not None and breakeven_months > 28):
        return "REVISE"
    return "GO"


class WorkspaceMultiAgentRequest(BaseModel):
    lang: str = Field(default="ar", pattern="^(ar|en)$")
    sectorName: str = Field(min_length=1, max_length=120)
    locationName: str = Field(min_length=1, max_length=120)
    areaSqm: float | None = Field(default=None, gt=0)
    dealType: str | None = Field(default=None, pattern="^(rent|buy)$")
    budgetEgp: float = Field(ge=0)
    initialCapexEgp: float | None = Field(default=None, ge=0)
    propertyDepositEgp: float | None = Field(default=None, ge=0)
    totalStartupCostEgp: float = Field(ge=0)
    expectedMonthlyRevenueEgp: float = Field(ge=0)
    cogsEgp: float | None = Field(default=None, ge=0)
    totalMonthlyPayrollEgp: float = Field(ge=0)
    monthlyRentEgp: float = Field(ge=0)
    extraMonthlyOpexEgp: float = Field(default=0.0, ge=0)
    netMonthlyProfitEgp: float
    breakEvenMonths: float | None = Field(default=None, ge=0)
    annualRoiPercent: float
    locationFitScore: float = Field(ge=0, le=100)
    competitionIndex: float = Field(ge=0, le=100)
    compareSummary: str | None = Field(default=None, max_length=800)


def create_app(
    database_path: Path | None = None,
    require_auth: bool | None = None,
) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    active_database_path = database_path or settings.database_path
    auth_required = settings.require_auth if require_auth is None else require_auth
    initialize_database(active_database_path)

    application = FastAPI(
        title=settings.title,
        description=settings.description,
        version=settings.version,
        docs_url=settings.docs_url,
        redoc_url=settings.redoc_url,
        openapi_url=settings.openapi_url,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type", "Authorization"],
    )

    MAX_TRACKED_HOSTS = 5000
    rate_buckets: OrderedDict[str, deque[float]] = OrderedDict()

    @application.middleware("http")
    async def rate_limit_middleware(request: Request, call_next):
        direct_host = request.client.host if request.client else "unknown"
        client_host = direct_host
        xff = request.headers.get("x-forwarded-for", "").strip()
        if xff and settings.trusted_proxy_hops > 0:
            hops = [part.strip() for part in xff.split(",") if part.strip()]
            idx = len(hops) - settings.trusted_proxy_hops
            if idx >= 0:
                candidate = hops[idx]
                try:
                    ipaddress.ip_address(candidate)
                    client_host = candidate
                except ValueError:
                    client_host = direct_host
        now = time.monotonic()
        if client_host in rate_buckets:
            rate_buckets.move_to_end(client_host)
        else:
            if len(rate_buckets) >= MAX_TRACKED_HOSTS:
                rate_buckets.popitem(last=False)
            rate_buckets[client_host] = deque()
        bucket = rate_buckets[client_host]
        while bucket and now - bucket[0] > 60.0:
            bucket.popleft()
        if len(bucket) >= settings.rate_limit_per_min:
            retry_after = max(1, int(60.0 - (now - bucket[0])))
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(retry_after)},
                content={
                    "detail": f"Rate limit exceeded. Retry after {retry_after} seconds.",
                    "retry_after_seconds": retry_after,
                },
            )
        bucket.append(now)
        return await call_next(request)

    def resolve_owner_id(request: Request) -> str | None:
        token = _extract_token(request)
        user = get_user_by_token(token, active_database_path) if token else None
        if auth_required and user is None:
            raise HTTPException(status_code=401, detail="Authentication required.")
        return user.id if user is not None else None

    @application.get("/", response_model=RootResponse, summary="Project information", tags=["General"])
    def read_root() -> RootResponse:
        return RootResponse(
            name=settings.title,
            description=settings.description,
            version=settings.version,
            docs_url=settings.docs_url,
        )

    @application.get("/health", response_model=HealthResponse, summary="Health check", tags=["Health"])
    def health_check() -> HealthResponse:
        return HealthResponse(status="ok")

    @application.get("/api/ai/status", response_model=ProviderStatus, tags=["AI"])
    def get_ai_status() -> ProviderStatus:
        return provider_status()

    @application.post("/api/auth/register", response_model=AuthResponse, status_code=201, tags=["Auth"])
    def post_register(payload: UserRegister, request: Request, response: Response) -> AuthResponse:
        try:
            auth_result = register_user(payload, active_database_path)
        except ValueError as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc
        response.set_cookie(
            key="rd_session",
            value=auth_result.token,
            httponly=True,
            samesite=settings.cookie_samesite,
            secure=request.url.scheme == "https",
            max_age=7 * 24 * 3600,
        )
        return auth_result.model_copy(update={"token": ""})

    @application.post("/api/auth/login", response_model=AuthResponse, tags=["Auth"])
    def post_login(payload: UserLogin, request: Request, response: Response) -> AuthResponse:
        auth_result = authenticate_user(payload, active_database_path)
        if auth_result is None:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        response.set_cookie(
            key="rd_session",
            value=auth_result.token,
            httponly=True,
            samesite=settings.cookie_samesite,
            secure=request.url.scheme == "https",
            max_age=7 * 24 * 3600,
        )
        return auth_result.model_copy(update={"token": ""})

    @application.post("/api/auth/logout", status_code=204, tags=["Auth"])
    def post_logout(request: Request, response: Response) -> None:
        token = _extract_token(request)
        if token:
            revoke_session(token, active_database_path)
        response.delete_cookie("rd_session")

    @application.get("/api/auth/me", response_model=UserPublic, tags=["Auth"])
    def get_me(request: Request) -> UserPublic:
        token = _extract_token(request)
        user = get_user_by_token(token, active_database_path) if token else None
        if user is None:
            raise HTTPException(status_code=401, detail="Not authenticated.")
        return user

    @application.post("/api/decisions", response_model=DecisionRecord, status_code=201, summary="Create a decision", tags=["Decisions"])
    def post_decision(payload: DecisionCreate, request: Request) -> DecisionRecord:
        owner_id = resolve_owner_id(request)
        return create_decision(payload, active_database_path, owner_id=owner_id)

    @application.get("/api/decisions", response_model=DecisionList, summary="List saved decisions", tags=["Decisions"])
    def get_decisions(request: Request) -> DecisionList:
        owner_id = resolve_owner_id(request)
        return DecisionList(items=list_decisions(active_database_path, owner_id=owner_id))

    @application.get("/api/decisions/memory/patterns", response_model=DecisionMemorySummary, summary="Summarize decision memory", tags=["Decision Intelligence"])
    def get_decision_memory(request: Request) -> DecisionMemorySummary:
        owner_id = resolve_owner_id(request)
        decisions = list_decisions(active_database_path, owner_id=owner_id)
        breakdown: dict[str, int] = {"on_track": 0, "mixed": 0, "missed": 0, "not_recorded": 0}
        lessons: list[str] = []
        with_outcomes = 0
        for item in decisions:
            st = item.twin.outcome.outcome_status
            breakdown[st] = breakdown.get(st, 0) + 1
            if st != "not_recorded":
                with_outcomes += 1
            if item.twin.outcome.lessons_learned.strip():
                lessons.append(f"{item.title}: {item.twin.outcome.lessons_learned.strip()}")
        return DecisionMemorySummary(
            total_decisions=len(decisions),
            decisions_with_outcomes=with_outcomes,
            outcome_breakdown=breakdown,
            recent_lessons=lessons[:5],
        )

    @application.get("/api/decisions/{decision_id}", response_model=DecisionRecord, summary="Get a saved decision", tags=["Decisions"])
    def get_saved_decision(decision_id: str, request: Request) -> DecisionRecord:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return decision

    @application.put("/api/decisions/{decision_id}", response_model=DecisionRecord, summary="Update a saved decision", tags=["Decisions"])
    def put_saved_decision(decision_id: str, payload: DecisionUpdate, request: Request) -> DecisionRecord:
        owner_id = resolve_owner_id(request)
        decision = update_decision(decision_id, payload, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return decision

    @application.put("/api/decisions/{decision_id}/status", response_model=DecisionRecord, summary="Update a decision status", tags=["Decisions"])
    def put_decision_status(decision_id: str, payload: DecisionStatusUpdate, request: Request) -> DecisionRecord:
        owner_id = resolve_owner_id(request)
        decision = update_decision_status(decision_id, payload.status, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return decision

    @application.put("/api/decisions/{decision_id}/comparison", response_model=DecisionRecord, summary="Save alternatives and criteria", tags=["Decision Intelligence"])
    def put_decision_comparison(decision_id: str, payload: DecisionComparisonUpdate, request: Request) -> DecisionRecord:
        owner_id = resolve_owner_id(request)
        decision = save_comparison(decision_id, payload.comparison, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return decision

    @application.post("/api/decisions/{decision_id}/comparison/score", response_model=DecisionScoring, summary="Calculate an explainable comparison", tags=["Decision Intelligence"])
    def post_decision_score(decision_id: str, request: Request) -> DecisionScoring:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return score_comparison(decision.comparison)

    @application.put("/api/decisions/{decision_id}/twin", response_model=DecisionRecord, summary="Update the Decision Twin", tags=["Decision Twin"])
    def put_decision_twin(decision_id: str, payload: DecisionTwinUpdate, request: Request) -> DecisionRecord:
        owner_id = resolve_owner_id(request)
        decision = save_twin(
            decision_id,
            payload.twin,
            active_database_path,
            owner_id=owner_id,
            event_summary="Updated Decision Twin model",
        )
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return decision

    @application.post("/api/decisions/{decision_id}/intelligence", response_model=DecisionIntelligenceReport, summary="Run full deterministic Decision Intelligence analysis", tags=["Decision Intelligence"])
    def post_decision_intelligence(decision_id: str, request: Request) -> DecisionIntelligenceReport:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return analyze_decision(decision)

    @application.post("/api/decisions/{decision_id}/simulate", response_model=SimulationResult, summary="Run What-If weight simulation", tags=["Decision Intelligence"])
    def post_decision_simulation(decision_id: str, payload: SimulationRequest, request: Request) -> SimulationResult:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return simulate_comparison(decision.comparison, payload.weight_overrides)

    @application.post("/api/decisions/{decision_id}/scenarios", response_model=DecisionRecord, summary="Save a What-If scenario to the Decision Twin", tags=["Decision Twin"])
    def post_decision_scenario(decision_id: str, payload: ScenarioCreateRequest, request: Request) -> DecisionRecord:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        sim = simulate_comparison(decision.comparison, payload.weight_overrides)
        scenario = SavedScenario(
            id=str(uuid4()),
            name=payload.name,
            weight_overrides=sim.applied_weights,
            notes=payload.notes,
            resulting_winner_id=sim.simulated_winner_id,
            resulting_scores={r.alternative_id: r.score for r in sim.simulated_results},
        )
        updated_twin = decision.twin.model_copy(
            update={"scenarios": [scenario, *decision.twin.scenarios][:20]}
        )
        saved = save_twin(
            decision_id,
            updated_twin,
            active_database_path,
            owner_id=owner_id,
            event_summary=f"Saved scenario: {payload.name}",
        )
        assert saved is not None
        return saved

    @application.post("/api/decisions/{decision_id}/locations/analyze", response_model=LocationComparisonReport, summary="Analyze decision locations", tags=["Location Intelligence"])
    def post_location_analysis(decision_id: str, payload: LocationAnalyzeRequest, request: Request) -> LocationComparisonReport:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        return analyze_locations(
            decision.twin.locations,
            reference_lat=payload.reference_lat,
            reference_lon=payload.reference_lon,
        )

    @application.post("/api/decisions/{decision_id}/feasibility", response_model=FeasibilityReport, summary="Save inputs and run deterministic financial feasibility analysis", tags=["Intelligence"])
    def post_decision_feasibility(decision_id: str, payload: FinancialInputs, request: Request) -> FeasibilityReport:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")

        updated_twin = decision.twin.model_copy(update={"financial_inputs": payload})
        updated_twin = append_history(updated_twin, "feasibility_updated", "Updated financial feasibility parameters and ran deterministic calculation.")
        save_twin(decision_id, updated_twin, active_database_path, owner_id=owner_id)

        profile = updated_twin.business_profile
        return calculate_feasibility(
            payload,
            currency=profile.currency or "EGP",
            available_budget=profile.initial_budget,
        )

    @application.post("/api/decisions/{decision_id}/ai/analyze", response_model=MultiAgentAnalysisResponse, summary="Run multi-agent AI analysis (when configured)", tags=["AI"])
    async def post_ai_analysis(decision_id: str, request: Request) -> MultiAgentAnalysisResponse:
        owner_id = resolve_owner_id(request)
        decision = get_decision(decision_id, active_database_path, owner_id=owner_id)
        if decision is None:
            raise HTTPException(status_code=404, detail="Decision not found.")
        report = analyze_decision(decision)
        context = {
            "title": decision.title,
            "question": decision.question,
            "context": decision.context,
            "status": decision.status,
            "alternatives": [a.model_dump() for a in decision.comparison.alternatives],
            "criteria": [c.model_dump() for c in decision.comparison.criteria],
            "deterministic_report": report.model_dump(),
            "assumptions": [a.model_dump() for a in decision.twin.assumptions],
            "risks": [r.model_dump() for r in decision.twin.risks],
        }
        return await orchestrate_decision_agents(context)


    @application.post("/api/workspace/multi-agent", tags=["AI"])
    async def post_workspace_multi_agent(payload: WorkspaceMultiAgentRequest, request: Request):
        resolve_owner_id(request)
        is_ar = payload.lang == "ar"
        sector = payload.sectorName
        location = payload.locationName
        budget = payload.budgetEgp
        rev = payload.expectedMonthlyRevenueEgp
        payroll = payload.totalMonthlyPayrollEgp
        rent = payload.monthlyRentEgp
        extra_opex = payload.extraMonthlyOpexEgp or 0.0
        fit = payload.locationFitScore
        comp = payload.competitionIndex
        comp_sum = payload.compareSummary

        if payload.initialCapexEgp is not None or payload.propertyDepositEgp is not None:
            capex_val = payload.initialCapexEgp or 0.0
            deposit_val = payload.propertyDepositEgp or 0.0
            startup = round(capex_val + deposit_val, 2)
        else:
            capex_val = payload.totalStartupCostEgp
            deposit_val = 0.0
            startup = round(payload.totalStartupCostEgp, 2)

        if payload.cogsEgp is not None:
            cogs_val = payload.cogsEgp
        else:
            implied_cogs = round(rev - rent - payroll - extra_opex - payload.netMonthlyProfitEgp, 2)
            cogs_val = max(0.0, implied_cogs)

        server_report = calculate_feasibility(
            FinancialInputs(
                capex=capex_val,
                property_deposit=deposit_val,
                monthly_rent=rent,
                monthly_salaries=payroll,
                other_fixed_costs=round(cogs_val + extra_opex, 2),
                average_order_value=rev if rev > 0 else 1.0,
                variable_cost_per_unit=0.0,
                expected_monthly_units=1.0 if rev > 0 else 0.0,
            ),
            currency="EGP",
            available_budget=budget,
        )
        profit = server_report.base_monthly_net_profit
        be = server_report.payback_months
        roi = server_report.annual_roi_percent if server_report.annual_roi_percent is not None else 0.0
        capital_gap = (
            server_report.budget_surplus_or_deficit
            if server_report.budget_surplus_or_deficit is not None
            else round(budget - startup, 2)
        )

        context = {
            "language": payload.lang,
            "business_profile": {
                "sector": sector,
                "target_zone": location,
                "area_sqm": payload.areaSqm,
                "deal_type": payload.dealType,
            },
            "financial_inputs": {
                "budget_egp": budget,
                "initial_capex_egp": capex_val,
                "property_deposit_egp": deposit_val,
                "monthly_rent_egp": rent,
                "monthly_payroll_egp": payroll,
                "extra_monthly_opex_egp": extra_opex,
                "expected_monthly_revenue_egp": rev,
            },
            "deterministic_feasibility": {
                "budget_egp": budget,
                "total_startup_cost_egp": startup,
                "capital_gap_egp": capital_gap,
                "expected_monthly_revenue_egp": rev,
                "monthly_rent_egp": rent,
                "monthly_payroll_egp": payroll,
                "extra_monthly_opex_egp": extra_opex,
                "net_monthly_profit_egp": profit,
                "break_even_months": be,
                "annual_roi_percent": roi,
                "location_fit_score": fit,
                "benchmark_competition_index": comp,
            },
            "location_comparison": comp_sum,
        }

        fallback_reason = "AI provider set to none"
        try:
            res = await orchestrate_decision_agents(context)
            if getattr(res, "status", None) == "completed" and getattr(res, "findings", None):
                return res
            fallback_reason = f"AI provider status: {getattr(res, 'status', 'not_configured')}"
        except Exception as exc:
            fallback_reason = f"AI provider error: {type(exc).__name__}"

        gap = budget - startup
        be_txt = f"{be} شهر" if (is_ar and be) else (f"{be} months" if be else ("غير محقق" if is_ar else "Unprofitable"))
        p_share = round((payroll / rev) * 100, 1) if rev > 0 else 0
        r_share = round((rent / rev) * 100, 1) if rev > 0 else 0

        # Same decision rules as the frontend feasibility engine (octoberZayedData.calculateFeasibility),
        # so the fallback verdict can never contradict the verdict shown next to it.
        verdict = _deterministic_verdict(profit, gap, startup, be)
        verdict_ar = {"GO": "GO — جدوى مالية مقبولة", "REVISE": "REVISE — يُنصح بتعديل التمويل أو المساحة قبل التعاقد", "HIGH_RISK": "HIGH_RISK — مخاطرة مرتفعة، لا يُنصح بالتعاقد بهذه الأرقام"}[verdict]
        verdict_en = {"GO": "GO — financially viable", "REVISE": "REVISE — adjust capital or area before signing", "HIGH_RISK": "HIGH_RISK — elevated risk; do not sign on these numbers"}[verdict]
        synth = (
            f"الخلاصة الحتمية لـ ({sector}) في ({location}): {verdict_ar} (عائد {roi}%، استرداد {be_txt})."
            if is_ar else
            f"Deterministic Verdict for ({sector}) in ({location}): {verdict_en} ({roi}% ROI, payback {be_txt})."
        )

        findings = [
            {
                "agent_role": "MarketResearchAgent",
                "role": "MarketResearchAgent",
                "status": "deterministic_fallback",
                "summary": f"[تحليل قواعد حتمية - بدون AI حي] المؤشر الاسترشادي للمنافسة في {location} هو {comp}/100 لقطاع {sector}." if is_ar else f"[Deterministic Rule - Non-AI] Benchmark saturation index in {location} is {comp}/100 for {sector}.",
                "key_points": [f"الإيراد الشهري المقدر: {int(rev):,} EGP" if is_ar else f"Projected Revenue: {int(rev):,} EGP", f"ملاءمة الموقع: {fit}/100" if is_ar else f"Location Fit: {fit}/100"],
                "facts": [f"Competition Index = {comp}/100", f"Revenue = {int(rev):,} EGP/mo"],
                "assumptions": ["مؤشرات سوق استرشادية ومدخلات المستخدم" if is_ar else "Benchmark indicators and user inputs", f"Fallback trigger: {fallback_reason}"],
            },
            {
                "agent_role": "FinancialFeasibilityAgent",
                "role": "FinancialFeasibilityAgent",
                "status": "deterministic_fallback",
                "summary": (f"[تدقيق مالي حتمي] صافي الربح {int(profit):,} EGP بعائد {roi}% واسترداد {be_txt}. " + (f"فائض سيولة {int(gap):,} EGP." if gap >= 0 else f"عجز تمويلي {int(abs(gap)):,} EGP.")) if is_ar else (f"[Deterministic Financial Audit] Net profit {int(profit):,} EGP ({roi}% ROI, payback: {be_txt}). " + (f"Surplus: {int(gap):,} EGP." if gap >= 0 else f"Shortfall: {int(abs(gap)):,} EGP.")),
                "key_points": [f"الرواتب من الإيراد: {p_share}%" if is_ar else f"Payroll share: {p_share}%", f"الإيجار من الإيراد: {r_share}%" if is_ar else f"Rent share: {r_share}%"],
                "facts": [f"Startup = {int(startup):,} EGP", f"Net Profit = {int(profit):,} EGP/mo"],
                "assumptions": ["ثبات المبيعات والتكاليف المدخلة" if is_ar else "Stability of entered revenue and OPEX"],
            },
            {
                "agent_role": "LocationIntelligenceAgent",
                "role": "LocationIntelligenceAgent",
                "status": "deterministic_fallback",
                "summary": f"[تحليل مكاني حتمي] موقع {location} سجل {fit}/100. {comp_sum}" if is_ar else f"[Deterministic Spatial Rule] {location} scored {fit}/100. {comp_sum}",
                "key_points": ["التحقق الميداني من سهولة الوقوف والتوصيل" if is_ar else "Verify parking and delivery access on-site"],
                "facts": [f"Location Fit = {fit}/100"],
                "assumptions": ["المسافة بخط مستقيم (Haversine)" if is_ar else "Straight-line Haversine distance"],
            },
            {
                "agent_role": "RiskRedTeamAgent",
                "role": "RiskRedTeamAgent",
                "status": "deterministic_fallback",
                "summary": ("[تحذير المخاطر الحتمي] " + ("التدفق النقدي سالب؛ خفّض المساحة أو الرواتب." if profit <= 0 else "الخطر الأكبر هو الالتزامات الثابتة في أول 90 يوماً.")) if is_ar else ("[Deterministic Risk Rule] " + ("Negative cashflow; reduce area or payroll." if profit <= 0 else "Primary risk is fixed overhead burn in first 90 days.")),
                "key_points": ["احتياطي تشغيل 3 أشهر خارج تكلفة التجهيز" if is_ar else "Keep 3-month OPEX reserve outside CAPEX"],
                "facts": [f"Fixed Overhead = {int(rent + payroll):,} EGP/mo"],
                "assumptions": ["عدم تأخر التراخيص" if is_ar else "No licensing delays"],
            },
            {
                "agent_role": "ExecutiveAdvisorSynthesizer",
                "role": "ExecutiveAdvisorSynthesizer",
                "status": "deterministic_fallback",
                "summary": synth,
                "key_points": [f"Net Profit: {int(profit):,} EGP/mo | ROI: {roi}%"],
                "facts": [f"Budget Gap = {int(gap):,} EGP"],
                "assumptions": ["محرك قواعد حتمية (AI الحي غير مفعل)" if is_ar else "Deterministic heuristic engine (Live AI not configured)"],
            },
        ]

        return JSONResponse({
            "executed": True,
            "status": "deterministic_fallback",
            "provider": "deterministic-heuristic-engine",
            "message": "تم التحليل عبر محرك القواعد الحتمية (AI الحي غير مضبوط في .env)." if is_ar else "Analyzed via Deterministic Heuristic Engine.",
            "findings": findings,
            "synthesis": synth,
        })


    @application.delete("/api/decisions/{decision_id}", status_code=204, summary="Delete a saved decision", tags=["Decisions"])
    def delete_saved_decision(decision_id: str, request: Request) -> None:
        owner_id = resolve_owner_id(request)
        if not delete_decision(decision_id, active_database_path, owner_id=owner_id):
            raise HTTPException(status_code=404, detail="Decision not found.")

    @application.get("/api/health")
    def api_health_check():
        db_ok = False
        try:
            with sqlite3.connect(active_database_path) as conn:
                conn.execute("SELECT 1").fetchone()
            db_ok = True
        except Exception:
            db_ok = False
        ai_info = provider_status()
        return {
            "status": "ok" if db_ok else "degraded",
            "service": "Right Decision API",
            "database": "connected" if db_ok else "error",
            "ai_configured": ai_info.configured,
            "ai_provider": ai_info.provider,
            "deterministic_engine": "active",
        }

    return application


class _DeferredApplication:
    """ASGI app that opens SQLite on first request, not when this module is imported.

    `uvicorn app.main:app` still serves the configured database. Tests import
    `create_app` and pass a temporary database, so importing this module must not
    open or migrate the developer's database.
    """

    def __init__(self) -> None:
        self._application: FastAPI | None = None

    def _load(self) -> FastAPI:
        if self._application is None:
            self._application = create_app()
        return self._application

    async def __call__(self, scope, receive, send):
        await self._load()(scope, receive, send)


app = _DeferredApplication()
