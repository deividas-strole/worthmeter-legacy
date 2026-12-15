# Accessibility and application states

Stage 14 approved: WCAG 2.2 AA target for applicable criteria plus native Android practices; not a compliance certification. TalkBack, scalable text up to 200% test target, 48×48 dp minimum controls, logical focus and traversal, readable labels, non-color cues, numerical alternatives, reduced motion and responsive layouts. Test physical Android with system text/display size, portrait/landscape, narrow/wide devices, system insets, keyboard and gesture back. Decorative skeleton/graphics hidden from screen reader; announce loading once and changes/errors without flooding slider speech. Focus on meaningful heading after navigation; restore origin on back. Gauge announces three USD/share estimates, not tick marks. Screen reader labels include metric, period, value, currency, selected/expanded/disabled state.

## State matrix

| Condition | UI and recovery |
|---|---|
| First load | Skeleton cards/rows and single loading message; no fake values. |
| Search typing | Inline spinner; discard outdated responses. |
| Refresh | Keep context, show indicator; no false freshness update. |
| Empty history/search | Neutral explanation; no results distinct from error. |
| Missing historical fact | Gap and em dash; zero distinct, negative signed; independently valid facts remain. |
| Unsupported / unverified coverage | Neutral explanation; valid history remains; no estimate until eligible. |
| Insufficient eligible input | Explain backend reason; do not run valuation. |
| Invalid scenario | Explain affected assumptions; preserve other valid results; hide gauge/range. |
| Reversed/equal range | Withhold ordered gauge; show individual values and explanation. |
| Treasury unavailable | Reference unavailable; eligible DCF continues. |
| Offline | Preserve search/company/assumptions; local education/settings remain. No new requests without connectivity. |
| Expired snapshot | Withhold valuation/current data; preserve assumptions; request refresh. |
| HTTP 400 | Validate input and correct. |
| HTTP 404 COMPANY_NOT_FOUND | Check ticker/CIK or return to search. |
| HTTP 409 AMBIGUOUS_TICKER | Candidate identity selection. |
| HTTP 429 RATE_LIMITED | Honor Retry-After if present; no uncontrolled retry; enable recovery when allowed. |
| HTTP 502 UPSTREAM_INVALID_RESPONSE | Financial service unavailable; retry. |
| HTTP 503 UPSTREAM_UNAVAILABLE | Retry after reliable deadline if supplied; not necessarily offline or expired. |
| HTTP 500 INTERNAL_ERROR | Generic failure, retry, optional request ID. |
| Timeout / network failure | Explain connection/timeout; preserve input and retry. |

Use stable backend codes, not guessing from message or status alone. `UNSUPPORTED_LISTING`, `UNVERIFIED_LISTING`, `UNVERIFIED_FINANCING`, `INSUFFICIENT_CONSECUTIVE_YEARS`, `STALE_SHARES`, `UNVERIFIED_SHARE_BASIS` map to distinct plain-language reasons. Preserve `MISSING_FILING_CONTEXT`, `INCOMPLETE_ANNUAL_DATA`, `CONFLICTING_FILING_FACTS` warnings. No stack traces, credentials or provider bodies. Support request ID is optional and user-controlled.

## Freshness and offline

Contract: SEC directory/Submissions/Company Facts cache 24h; Treasury 2h. Original per-source timestamps survive cache hits. Successful responses stale:false. Explicit refresh repeats GET respecting cache, shared refresh, rate limits and cooldown. Expired backend data withheld after failed refresh; 503 may have multiple causes. No API-provided expired snapshot on failure. Client may recalculate an active, still-valid loaded financial snapshot offline, showing source dates and offline status. Do not persist a financial database or claim data is current after expiry. Define exact client expiration from per-source times, clock skew and share eligibility with contract review before implementation; conservative withhold when cannot verify validity. Preserve assumptions when invalidated. No live market data.

## Contrast verification

Recomputed WCAG relative luminance for exact token pairs in final review; normal text target 4.5:1, large text and essential nontext contrast target 3:1 as applicable. See `design-decisions.md` for measured pairs. All actual states/foreground/background pairs still need testing. Do not use #64748B on #334155 for essential boundary without change; use primary card surface or validated outline. Avoid brand teal as text on white; functional teal is approved. Focus indication, error text, controls and chart markers tested in both themes. Avoid relying on hue; scenario labels and numeric estimates always visible.

## Acceptance checks (all pending implementation)

- Light/dark contrast, 100/150/200% text, 48dp targets, reflow and reduced motion.
- TalkBack reading order, focus, gauge labels, sliders/numeric input, chart alternatives, error announcements.
- Initial loading, refresh, empty search/history, ambiguous ticker, offline, timeout, 429/503 recovery, expired data.
- Missing/zero/negative and large exact decimal strings, unsupported eligibility, independent scenarios, reversed/equal range, Treasury unavailable.
- Navigate back and forth preserving search/company/assumptions; theme persistence, clear history no active-session loss; source links and email fallback.
- Verify physical device builds, deterministic tests, accessibility scanner/manual TalkBack, actual financial evidence coverage and model fixture. Do not claim tests passed based on design preview.
