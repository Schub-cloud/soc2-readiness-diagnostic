# SOC 2 readiness diagnostic

A single-page self-assessment: 5 context questions and 16 control questions produce a readiness score, a breakdown by area, priority gaps and an estimated roadmap. It is a self-reported indicator, not an audit opinion.

Everything is in `index.html` (no build step). Open it in a browser to run it.

- **Settings:** `CALENDLY_URL`, `LEAD_ENDPOINT` and `LEAD_MODE`, at the top of the script. Set `LEAD_ENDPOINT` to `""` when testing by hand; otherwise every completed form sends a real lead.
- **Content and scoring:** `DOM` (areas), `Q` (questions, options worth 0–3 points) and `band()` (score ranges).

## Test

Needs Node.js and Playwright with Chromium. All network traffic is blocked, so no lead is sent.

```bash
node tests/smoke.js
```
