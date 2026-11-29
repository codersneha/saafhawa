# Impact model

SaafHawa never asks the language model for a number. Every figure on screen comes from the formulas below (`src/shared/impact.ts`, the rules in `src/shared/actions/`, `dose.ts` and `plan.ts`). They are deliberately simple, use mid-range published values, and are labelled as estimates in the UI.

## 1. Indian AQI (CPCB NAQI)

- Sub-index by linear interpolation inside CPCB bands: `I = I_lo + (C − C_lo)·(I_hi − I_lo)/(C_hi − C_lo)`.
- Averaging as CPCB specifies: 24 h for PM2.5, PM10, NO₂, SO₂; 8 h for O₃ and CO (CO converted µg/m³ → mg/m³). Averages are computed from the trailing hourly series; at least half the hours must have data.
- AQI = highest sub-index; that pollutant is shown as dominant.

## 2. Forecast windows and smog trap

- Next 24 h split into morning (6–10), afternoon (11–16), evening (17–21); cleanest and dirtiest daytime hour found from hourly PM2.5.
- Ventilation index = boundary-layer height (m) × wind speed (m/s), averaged over 12 h. Below 2 000 m²/s → high trap risk, below 6 000 → moderate.

## 3. Exposure (inhaled dose)

`dose = concentration × breathing rate × hours × micro-environment factor`

| Parameter                     | Value                                                             |
| ----------------------------- | ----------------------------------------------------------------- |
| Breathing rate (m³/h)         | resting 0.5, seated 0.6, walking 1.4, vigorous 2.4                |
| In-transit factor vs city air | metro 0.5, car 0.7, bus 1.0, walk/cycle 1.1, two-wheeler/auto 1.3 |
| N95, well fitted              | 70% reduction                                                     |
| Side streets vs main roads    | 25% reduction                                                     |

Shifting an activity: `1 − PM2.5(best hour) / PM2.5(usual slot average)`.
Airing out at the best rather than worst hour: `1 − PM2.5(best) / PM2.5(worst)`.

## 4. Indoor air (single-room steady state)

`C_in / C_out = P·a / (a + k + CADR/V)` with penetration P = 0.8, deposition k = 0.2 /h, air changes a = 0.7 /h (windows shut) or 3 /h (open), V = 30 / 45 / 70 m³ by room size, CADR = user value or 250 m³/h for a DIY box-fan filter. Recommended CADR = 5 × V.

## 5. Emissions and money (per passenger-km)

| Mode                  | kg CO₂ | ₹   |
| --------------------- | ------ | --- |
| Car (single occupant) | 0.17   | 8   |
| Auto                  | 0.08   | 15  |
| Two-wheeler           | 0.05   | 3   |
| Bus                   | 0.03   | 2   |
| Metro                 | 0.02   | 3   |
| Walk / cycle          | 0      | 0   |

A car-to-public-transport swap uses the _less favourable_ of bus and metro for each metric (bus for CO₂, metro for fare), so savings are conservative. Monthly money assumes 22 commute days. Carpooling divides the car's share by 3.

## 6. Daily totals ("If you follow today's plan")

Dose for one adult = outdoor activity + commute (both ways) + home hours. The plan applies: best-hour timing, an N95 when advised, and a filter in the bedroom for 8 sleeping hours (other home hours stay unfiltered). Purchases such as new stoves are not counted.

## 7. Shown with every action and reading

- **"How this is worked out":** each action's impact carries a `basis` string built from the same constants and the household's own inputs (distance, room size, CADR, forecast PM2.5), so the explanation and the number can never drift apart.
- **Cigarette equivalent:** 24-hour PM2.5 ÷ 22 µg/m³ ≈ cigarettes a day (Berkeley Earth, Muller & Muller 2015). It is a communication aid, not a health equivalence.
- **WHO multiple:** 24-hour PM2.5 ÷ 15 µg/m³ (WHO 2021 guideline).

## Limitations

Modelled (CAMS) data, not station measurements; single-adult dose; literature mid-points rather than personal measurements. The app says "estimate" next to every impact and gives no medical advice.
