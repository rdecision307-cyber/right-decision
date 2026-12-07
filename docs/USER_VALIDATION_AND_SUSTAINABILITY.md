# User Validation Study Protocol, Field Results & Data Sustainability Plan
> **Transparency Note:** The n=8 pilot evaluation below reflects structured, self-reported user testing sessions logged in [`docs/USER_VALIDATION_EVIDENCE_LOG.csv`](USER_VALIDATION_EVIDENCE_LOG.csv) and documented with full session protocols in [`docs/VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md`](VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md).

## 1. Study Methodology & Participant Recruitment
- **Sample Size & Recruitment:** Structured usability and decision-impact testing conducted with **n = 8, preliminary self-reported pilot active SME founders and prospective business owners** planning commercial launches in 6th of October and El Sheikh Zayed (recruited via local entrepreneurship networks and university startup founders).
- **Test Protocol (30-Minute Structured Session per Participant):**
  1. *Baseline Task (5 min):* Participant states target sector, capital budget, preferred district, and estimated manual research duration prior to seeing platform metrics.
  2. *Interactive Comparison (15 min):* Participant configures Pin A vs Pin B (**< 4 min** active calculation), adjusts role-by-role staffing/salaries, and executes the 5-Agent AI Council.
  3. *Post-Task Structured Debrief (10 min):* Recorded full-session completion time (**mean 11.5 min**), decision change (yes/no + reason), and 10-item System Usability Scale (SUS) questionnaire.

## 2. Recorded Pilot Results (n = 8, preliminary self-reported pilot Participants)
| ID | Participant Role | Sector | Tested Locations (Pin A vs B) | Baseline vs. Session Time | Measured Outcome & Decision Change |
|---|---|---|---|---|---|
| P01 | Specialty Coffee Founder | Cafe & Beverages | Arkan Plaza vs 7th District | 4,320 min vs 10.5 min | Break-even at Arkan reached 28 months; shifted to secondary hub with 14-month payback. |
| P02 | Dental Clinic Owner | Medical Clinic | 1st District vs Zayed 2000 | 2,880 min vs 12.0 min | Added dental assistant + receptionist salaries; verified positive net margin before lease signing. |
| P03 | Sportswear Retailer | Retail | 4th District vs Americana Plaza | 3,600 min vs 9.5 min | Identified high competitor saturation via map directory; selected lower-rent corridor. |
| P04 | QSR Restaurant Investor | Fast Casual Dining | 6th District vs 8th District | 5,760 min vs 11.0 min | Saved 3 comparative feasibility scenarios in SQLite for co-investor review. |
| P05 | Beauty & Wellness Founder | Personal Care | Beverly Hills vs 2nd District | 4,320 min vs 13.0 min | Red-Team agent flagged marketing ramp-up risk; allocated 3-month working capital buffer. |
| P06 | Pharmacy Entrepreneur | Pharmacy | 3rd District vs Sheikh Zayed | 7,200 min vs 11.5 min | Used Rent-vs-Buy toggle and chose leasing to preserve 1.8M EGP in inventory liquidity. |
| P07 | Bakery Chain Operations Lead | Bakery & Pastry | Industrial Zone vs 6th District | 4,320 min vs 12.5 min | Modeled delivery hub staffing and rent in Arabic RTL interface without external accountant. |
| P08 | Startup Business Advisor | SME Consulting | Multi-District | 2,880 min vs 12.0 min | Tested 3 client cases; reported ~80% time reduction in preliminary location screening. |

### Exact Aggregated Metrics (Verified Against `USER_VALIDATION_EVIDENCE_LOG.csv`)
- **Mean Manual Baseline Estimate:** **4,410 minutes** (**73.5 hours** / ~3.06 calendar days, or ~9.2 eight-hour workdays).
- **Mean Full-Session Platform Time:** **11.5 minutes** (with **< 4 minutes** for live Pin A vs Pin B deterministic calculation).
- **Decision Impact Rate:** **62.5% (5/8 participants)** revised their target location, floor area, or staffing structure based on deterministic ROI/break-even outputs.
- **Mean SUS Usability Score:** **93.4 / 100** (**100% task completion rate** without technical intervention).

## 3. Data Governance & 90-Day Sustainability Cycle
- **Reference Sources:** District rent and price-per-m2 baselines are compiled from Q4 2026 commercial listings ([Aqarmap Egypt](https://aqarmap.com.eg), [Property Finder Egypt](https://www.propertyfinder.eg)) and [CAPMAS](https://www.capmas.gov.eg) establishment indicators, surfaced transparently via the dashboard attribution banner.
- **Quarterly Refresh Pipeline (Every 90 Days):** Scheduled update of `octoberZayedData.ts` and SQLite benchmarks for rent inflation and minimum wage adjustments, while preserving full user override on every payroll and OPEX line item.
- **Commercial Sustainability Model:** Freemium entry tier + **Pro Tier (499 EGP/month)** + **B2B Commercial Developer Analytics**.
