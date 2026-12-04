# Market Data Sources, District Sampling Registry & Evaluation Methodology

## 1. Commercial Rent & Price-per-m2 Benchmark Registry (6th of October & El Sheikh Zayed)
All baseline district rent ranges in `frontend/src/data/octoberZayedData.ts` and `backend/app/main.py` are derived from Q4 2026 commercial retail/shop listings across two primary Egyptian real-estate portals:
- **Aqarmap Egypt (Commercial Rent Section - 6th of October & Sheikh Zayed):** `https://aqarmap.com.eg/ar/for-rent/commercial/cairo/6th-of-october/`
- **Property Finder Egypt (Commercial Shops for Rent - Giza / October & Zayed):** `https://www.propertyfinder.eg/en/rent/commercial-for-rent.html`

### Sampled District Breakdown (n = 45 Commercial Retail Units, Q4 2026)
| Zone / District Cluster | Sample Size | Observed Asking Rent (EGP/m2/month) | Median Benchmark Used | Commercial Profile |
|---|---|---|---|---|
| 6th of October - 1st, 2nd, 3rd, 4th Districts | 14 units | 420 - 680 EGP/m2 | 550 EGP/m2 | Neighborhood street retail & clinics |
| 6th of October - 6th, 7th, 8th Districts | 12 units | 480 - 750 EGP/m2 | 650 EGP/m2 | High-density residential & student corridors |
| 6th of October - Industrial Zone | 6 units | 350 - 520 EGP/m2 | 450 EGP/m2 | Central kitchens, bakeries & B2B storage |
| El Sheikh Zayed - Zayed 2000 & Beverly Hills | 7 units | 1,100 - 1,650 EGP/m2 | 1,350 EGP/m2 | Strip malls & gated community retail |
| El Sheikh Zayed - Arkan & Americana Plaza Hubs | 6 units | 1,950 - 2,450 EGP/m2 | 2,200 EGP/m2 | Tier-1 open-air commercial & F&B destinations |

- **Dispersion Calculation:** `2,200 EGP/m2 (Tier-1 Zayed Hub) / 450 EGP/m2 (Industrial/Secondary October) = 4.89x (>400% spatial rent variance)`.

## 2. SME Establishment & Attrition Reference (Egypt CAPMAS)
- **Official Portal:** [Egypt CAPMAS (Central Agency for Public Mobilization and Statistics)](https://www.capmas.gov.eg) - *Annual Bulletin of Economic Census & Establishment Statistics (Private Sector Micro & Small Enterprises in Wholesale/Retail Trade and Accommodation/Food Service Activities)*.
- **Analytical Use:** Grounds the problem statement that micro and small commercial establishments (fewer than 10 employees) constitute the vast majority of private commercial units in new urban communities and face acute cash-flow fragility when fixed lease obligations exceed gross-margin thresholds.

## 3. Traditional Consultancy Cost & Turnaround Baseline
- **Method:** Direct telephone/written quotation survey conducted in November 2026 across 4 SME financial advisory offices in Giza & Greater Cairo for a standard single-branch commercial feasibility study (**15,000 - 45,000 EGP**, **7 - 21 business days**).

## 4. Pilot Field Validation Raw Records (n = 8)
- **Session Telemetry Log:** [`docs/USER_VALIDATION_EVIDENCE_LOG.csv`](USER_VALIDATION_EVIDENCE_LOG.csv)
- **Raw 10-Item SUS Questionnaire Scores (Q1-Q10):** [`docs/SUS_RAW_QUESTIONNAIRE_RESPONSES.csv`](SUS_RAW_QUESTIONNAIRE_RESPONSES.csv)
- **Session Audit Cards:** [`docs/VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md`](VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md)
