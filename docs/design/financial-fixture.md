# Financial calculation fixture

Fictional Example Corporation (EXMP), USD, valuation date 2026-03-01; shares 10,000,000 as of 2026-02-01. Synthetic dates and identifiers are not actual SEC filings. Underlying engine `FCFE_DCF_V1` uses median $82M from eligible 2023–2025 FCFE $75M, $82M, $90M. Horizon 5 years. No separate cash/debt adjustment. Bounds growth −10..15%, cost equity 6..25%, terminal 0..3%, discount minus terminal ≥2 percentage points. Rates passed as decimal strings representing percentage points. Validate each scenario independently. Base 3/10/2.5; bear 1/12/2.5; bull 5/8/2.5. Standard mode continuously derives offsets −2/+2 growth and +2/−2 discount, terminal same. Advanced independent; never silently clip. Production uses existing decimal engine, not visual preview calculations.

| FY | CFO $M | Capex $M | FCF $M | Net borrowing $M | Est. FCFE $M |
|---|---:|---:|---:|---:|---:|
| 2016 | 55 | 15 | 40 | — | — |
| 2017 | 40 | 45 | -5 | — | — |
| 2018 | — | — | — | — | — |
| 2019 | 65 | 65 | 0 | — | — |
| 2020 | 68 | 20 | 48 | -2 | 46 |
| 2021 | 76 | 18 | 58 | — | — |
| 2022 | 82 | 20 | 62 | — | — |
| 2023 | 97 | 22 | 75 | 0 | 75 |
| 2024 | 100 | 20 | 80 | 2 | 82 |
| 2025 | 110 | 24 | 86 | 4 | 90 |

The 2018 row represents an illustrative gap, not a fabricated actual reporting date. Amounts shown compactly, null distinct from zero. Example FY2025 debt proceeds 8M and principal repayments 4M. Treasury 4.25% hypothetical example; not current data, not used in DCF.

| Scenario | Growth | Cost equity | Terminal growth | PV forecast $M | PV terminal $M | Equity $M | Per share | PV terminal % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Bear | 1% | 12% | 2.5% | 303.90 | 527.63 | 831.53 | $83.15 | 63.45% |
| Base | 3% | 10% | 2.5% | 338.06 | 806.68 | 1,144.74 | $114.47 | 70.47% |
| Bull | 5% | 8% | 2.5% | 377.07 | 1,327.40 | 1,704.48 | $170.45 | 77.88% |

| Base year | Projected FCFE $M | PV $M |
|---|---:|---:|
| 1 | 84.46 | 76.78 |
| 2 | 86.99 | 71.90 |
| 3 | 89.60 | 67.32 |
| 4 | 92.29 | 63.04 |
| 5 | 95.06 | 59.03 |

Base undiscounted terminal value at year 5 $1,299.16M. Totals computed unrounded. Independent Python Decimal verification in final review, not a run of production engine. Gauge base fraction ~35.88% of span (not shown as a score). FCF=operating cash flow−capex; FCFE=FCF+verified net borrowing; projected FCFE_t=base×(1+g)^t; PV_t=FCFE_t/(1+r)^t; TV_5=FCFE_5×(1+gt)/(r−gt); PV_TV=TV_5/(1+r)^5; equity=sum PV_t+PV_TV; per share=equity/shares. All examples hypothetical and assumption-dependent.
