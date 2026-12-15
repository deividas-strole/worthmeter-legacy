# Component specifications

Use tokens in ../design-system.md. Names below are responsibilities, not mandatory separate files or a new architecture. Components must be controlled and accessible; extract only when useful. Do not install dependencies until implementation design approval.

| Component | Behavior and variants |
|---|---|
| AppButton / IconButton | Primary solid, secondary outline, text, icon; 52 dp standard, 48 min target, 16 horizontal padding, 20 icon, 8 gap, 12 radius. Default, pressed, focused, disabled, loading; clear reason for disabled; guard duplicate requests. |
| AppCard / MetricCard | 12 radius, 16 padding, subtle border; metrics explicit unit/period, full detail; 16 radius valuation card. Responsive grids. |
| SearchField / AppTextInput | 52 dp min height, radius 8, labels and inline validation, clear action; numeric suffix %, proper keyboard and signed decimal text. Preserve incomplete text during edits. |
| SliderInput / AssumptionControl | 4dp track, 20dp thumb, ≥48dp target, min/max labels, step 0.1pp; accessible numeric alternative, clamp only visual slider position not actual invalid input. Live local engine updates, meaningful help. |
| SegmentedControl / ScenarioCard | Text labels, selected state announced, keyboard/focus support, base default; scenario cards bear/base/bull with full assumptions. |
| CompanyListItem | Whole row selectable; ticker + CIK identity, generic icon, name wraps; 64dp min height. |
| WorthMeterGauge | 180° linear monetary axis. Bear left, bull right, base needle; position f=(base−bear)/(bull−bear), angle π(1−f) from right horizontal with y upward. Use full precision before final geometry. Valid ordered distinct range only. All values explicitly labeled. Neutral/slate/blue/teal gradient reference, no rating or percent. Same component across overview/calculator/results. Support coincident base with one endpoint if range distinct, no artificial offset. Equal range displays numbers only. Reduced motion immediate. |
| CashFlowChart / ForecastChart | Historical bars from zero, negatives below, missing period gap vs zero marker. Forecast purple dashed, Y1–Y5, optional PV bars blue, labels/units/legend, selectable period alternate and numerical table. Do not distort or interpolate. |
| ValuationComposition | Stacked horizontal bar representing present values of forecast and terminal divided by equity; exact numbers/percentages separately. No undiscounted TV in bar. |
| FinancialDataTable | Right aligned tabular numbers; newest fiscal period first, full dates and units, selected-metric narrow layout, larger text reflow/scroll, explicit missing. |
| DataSourceCard / FreshnessIndicator | Actual timestamps, reporting periods, source/filing links and derived input references; unavailable when unknown. |
| StatusBanner / EligibilityNotice | Info/warning/error/success use label + icon; explain code and recovery. Not valuation judgments. |
| SectionHeader / ExpandableSection | Headings, expandable definitions/details, expanded state announcement. |
| LoadingState / EmptyState / ErrorState | Hybrid skeleton + inline loading; no fake data; clear recovery; request ID optional. |
| EducationalDisclaimer / ScreenContainer | Readable short or extended disclaimer; safe-area, scrolling, keyboard, focus and themes. |

All buttons must grow as necessary for text scaling. Use functional semantic contrast, not decorative border for focus. Chart bar hit areas may be too small in 10-year views; equivalent accessible period picker/table mandatory. No animation that delays calculation or hides validity. Actual chart and icon library integration pending.
