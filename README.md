# SOC 2 readiness diagnostic

A single-page self-assessment: 5 context questions and 16 control questions produce a readiness score, a breakdown by area, priority gaps and an estimated roadmap. It is a self-reported indicator, not an audit opinion.

Everything is in `index.html` (no build step). Open it in a browser to run it.

- **Settings:** `CALENDLY_URL` and `LEAD_ENDPOINT`, at the top of the script. `LEAD_ENDPOINT` is empty, so completed assessments are not sent anywhere. Set it to Schub's own endpoint to receive leads as JSON.
- **Content and scoring:** `DOM` (areas), `Q` (questions, options worth 0–3 points) and `band()` (score ranges).

## Test

Needs Node.js and Playwright with Chromium. All network traffic is blocked, so no lead is sent.

```bash
node tests/smoke.js
```
