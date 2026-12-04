# End-to-End Walkthrough & Video Presentation Guide
- **Recorded Video File:** [`submission/demo.mp4`](demo.mp4)
- **Interactive Presentation Deck:** [`submission/PITCH_DECK.html`](PITCH_DECK.html)

## Complete User Journey (Input to Saved Decision)
1. **Secure Authentication (`/login`):** Sign in or register via `HttpOnly` session cookie with `PBKDF2-HMAC-SHA256` password hashing.
2. **Project & Capital Setup (`/dashboard` - Section 1):** Select business sector, budget (`3,500,000 EGP`), floor area (`120 m2`), and lease vs. ownership mode.
3. **Interactive Spatial Comparison (`Pin A vs Pin B` - Sections 2 & 3):** Place Pin A (e.g., Arkan Plaza) and Pin B (e.g., 7th District) on OpenStreetMap to compare Haversine distance (`km`), competitor count, monthly rent, and net monthly profit side-by-side.
4. **Deterministic Payroll & Feasibility Audit (Section 4):** Add/edit job roles and monthly salaries and observe real-time updates to Break-even Months and Annual ROI (%).
5. **Anti-Hallucination Multi-Agent AI Council (Section 5):** Trigger the 5-agent advisory council (Market, Finance, Location, Red-Team, Executive Synthesizer) with automated separation between verified quantitative facts and strategic assumptions.
6. **Database Persistence:** Save the study to SQLite and reload it from the saved studies drawer.
