# Design decisions and implementation handoff

## Owner approval record

Stages approved in conversation: 1 Modern Financial Intelligence; 2 three-candlestick logo #2, dark icon/splash, Stock Fair Value; 3 Modern Financial Blue tokens, system default; 4 Inter, formatting/accessibility; 5 Refined Flat, spacing, buttons/cards/inputs/Lucide; 6 Research-first, dedicated detail actions, five local history entries; 7 Financial Intelligence home, hybrid search, grouped results, revised stock fair-value copy; 8 Balanced Overview **with gauge** (not horizontal range); 9 Chart First, vertical bars, single metric; 10 Live Valuation, Standard/Advanced and real-time updates; 11 Financial Intelligence, vertical selectable cards and optional comparison table, stacked horizontal contribution bar; 12 Financial Intelligence Learn, static CAPM, six local topics; 13 Financial Intelligence Settings, email support; 14 context-preserving states, offline policy and accessibility. The product owner confirmed approval of Stage 15 and authorized importing the consolidated documentation on December 14, 2026.

## Verified against repository

Issue #19 open; #12/#13/#14 open as retrieved during final review. Reviewed AGENTS.md, requirements.md, valuation-methodology.md (prior Stage 10 read), api-specification.md and valuation inputs/DCF source. The Stage 15 review preceded the documentation import. Engine supports exact percentage-point assumptions, independent validation, ordered range and FCFE_DCF_V1. Public live coverage may be limited by absence of production review evidence; valid history does not imply valuation. API search 1–100, default 20, 409 candidates; cache durations and reason codes documented. See source documents for authoritative rules. No production engine tests rerun at this design stage.

## Final reconciliation

- Stage 8 owner choice supersedes horizontal range recommendation; three valuation screens use gauge, not score or trade signal.
- FCF is derived from reported CFO and capex, not necessarily a direct filing fact. Keep API name `reportedFreeCashFlow` and explain derivation. Distinguish FCFE, historical vs projected cash flow and conditional per-share estimates.
- API uses exact decimal strings; no JS Number conversion for monetary or share calculation/display. Retain null vs zero and source metadata. Engine validation is authoritative; gauge extra equal-range guard does not modify engine.
- Stage 14 preview values and chart proportions were illustrative; canonical financial fixture recalculated independently here. Any discrepancy in earlier previews is superseded by verified fixture.
- SEC cache expiration is not financial reporting age. No new backend stale success behavior. Client expiry design requires contract reconciliation, no unsupported persistent data cache.
- Actual source dates and eligibility warnings drive display; no inventing source metadata or implying endorsement.
- Static CAPM (not second live calculator); local educational content, no market quotes or recommendations.

## Issue mapping (proposed final split)

| Issue | Scope | Acceptance evidence to collect |
|---|---|---|
| #12 | Theme, UI primitives, navigation, Research, search/results, overview identity/eligibility/source action, local preferences and recent history; Settings shell | Environment API URL, search exact identity and ambiguity, loading/empty/network/unsupported states, stale-response handling, persistence, physical Android test |
| #13 | Overview gauge and FCF preview; historical financials/period details, calculator, results, shared charts, accessibility | Annual history, local existing engine, independent scenario validation and reset, gauge correctness, offline/expiration policy, decimal fixtures, TalkBack/contrast, physical device |
| #14 | Learn, methodology/CAPM/glossary/example, source provenance, disclaimer, About/support/privacy/license destinations | Correct method and version, source links/dates, legal review, no automatic beta, labels/contrast/navigation, offline education |

The existing issue bodies are narrower than some newly approved UX details (recent history, Settings, advanced mode, gauge, etc.). Update issue acceptance criteria or split explicitly before work. No scope expansion silently. Recommend using existing #12–14 with documented scope additions rather than adding a new issue solely for Settings. Owner approval required. The documentation records the mapping for future scope review. Each implementation issue retains its own approval checkpoint.

## Remaining work and gates

- Review the imported package and verification evidence. Commit, push, and issue closure each require explicit authorization under AGENTS.md.
- Brand board is approved concept; final faithful vector, dark adaptive icon and splash production exports are not ready; owner verify final assets before implementation/release. Static screen board is reconstructed reference, not original interactive conversation previews, not pixel-perfect. Final screen dimensions and native rendering need verification.
- Theme/tint/contrast checks, font sourcing and licenses; actual Expo-compatible chart/navigation/icon and storage dependencies to evaluate. No package versions selected.
- Exact client freshness expiration and retry mechanics, numeric keyboard, real data coverage and Android tests pending. API contract takes precedence; stop for explicit changes.
- Confirm active support mailbox, website, publisher/copyright attribution, privacy policy and data handling, actual dependency notices and final legal text before publishing. No fabricated contact values.
- No authentication, databases, monetization, market quotes, watchlist, portfolio, report export or publishing within #19.

## Acceptance review

| #19 criterion | Review status |
|---|---|
| Requirements, method, API, engine review | Reviewed |
| Visual identity/palette/type/themes | Stages 1–5 approved; production asset exports pending |
| Navigation/journeys | Stage 6 approved |
| Mockups/specs of all required screens | Stages 7–13 and consolidated Stage 15 reference approved |
| Components, units, accessibility, states | Stages 5/9/10/14 approved; device testing later |
| No misleading market quotes/advice | Explicitly specified |
| Design docs and mockups stored in repo | Imported under docs/design-system.md and docs/design/ |
| Map issues and obtain final owner approval | Stage 15 handoff approved and mapping documented; follow-on issue scope remains subject to its own approval |

## Recomputed token contrast ratios

Exact pairs (foreground/background): #0F172A/#FFFFFF 17.85; #475569/#F1F5F9 6.92; #FFFFFF/#2563EB 5.17; #0F766E/#FFFFFF 5.47; #F8FAFC/#1E293B 13.98; #94A3B8/#1E293B 5.71; #60A5FA/#1E293B 5.75; #14B8A6/#FFFFFF 2.49 (fails normal text); #64748B/#F1F5F9 4.34 (fails normal text); #64748B/#1E293B 3.07 (essential nontext only); #64748B/#334155 2.18 (fails essential nontext); #0F172A/#60A5FA 7.02. Calculated using relative luminance, not device measurements.
