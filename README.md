# Productive Time Audit

**Decision:** Replace a blended lost-time assumption with a cohort estimate, and send post-rollout drift to investigation. On the 45-day synthetic holdout, cohort rates reduce paid-minute-weighted absolute error from **6.1420 to 0.8257 percentage points**. This is a forecast validation control, not a staffing optimizer.

[Open the stand-alone interactive demo](https://rydham-ops-dec18.vercel.app/shrinkage-forecast-calibration/)

![Observed purple circles versus teal forecast diamonds across three holdout windows](docs/preview.svg)

## Run the audit

```sh
python audit.py
node acceptance.cjs
python -m http.server 8000 -d docs
```

Open http://localhost:8000. The acceptance harness exercises baseline, multiple independent filters together, change attribution, alternative policy, chart/CSV parity and reset using a lightweight DOM test double. Browser and mobile accessibility require separate checks.

## Ledger and method

- Seed 180632. Grain: day × site × channel × shift × work bucket × segment. 125 days × 100 sites × 3 channels × 2 shifts × 2 non-overlapping work buckets × 40 segments = **6,000,000 synthetic facts**. Each fact has minutes paid (30–120) and lost; lost minutes never exceed paid. Site hierarchy: 25 sites per region. The work bucket design identifies mutually exclusive segment cohorts, not duplicated amounts of time.
- Assumptions: region, channel, shift, work bucket and weekend effects plus segment-level variation. A coaching rollout raises evening chat lost-time rate beginning on day 96. No real financial or employee data.
- Days 1–80 train the rates (3.84M rows). Days 81–125 are never used for fit (2.16M). Aggregate evaluation by 15-day window × region × channel × shift × work bucket. 144 holdout cells. Captured lost-minute checksum 105,295,102. Python audits ledger counts, bounds and conservation; no oversized raw file.
- Forecast per cell = held-out paid minutes × training loss rate. Using observed paid time isolates forecast-rate error; this is not a paid-time volume or individual-count forecast. Weighted absolute error = sum(abs(actual − forecast))/sum(paid), reported in percentage points. Trigger threshold is a simulated operational policy and is not a statistical confidence limit.
- The browser uses the 144 aggregates and training rates; CSV includes visible cohort evidence and exact forecast values. Shrinkage predictions in this portfolio refer to lost productive time, not inventory, staffing levels or headcount.

## Skills → evidence

| Skill | Evidence |
|---|---|
| Workforce forecasting and time accounting | `audit.py`: temporal holdout, paid/lost balances and post-rollout drift |
| Python analytical automation | `audit.py`: seeded generation and group reconciliation |
| KPI and operational controls | `docs/app.js`: paid-minute-weighted error, policy sensitivity and review flags |
| UAT and evidence reconciliation | `acceptance.cjs`: observed checks for scope, policy, parity and reset |
| Interactive data visualization | `docs/app.js`: fixed-axis paired-point chart with exact textual equivalents and export |

## Dashboard redesign

The decision board leads with three comparable forecast policies, then diagnostics and the exception queue. The scenario rail keeps filters out of the way until needed.

[Open the redesigned dashboard](https://rydham-ops-dec18.vercel.app/shrinkage-forecast-calibration/) · [Design notes](docs/design-notes.md)
