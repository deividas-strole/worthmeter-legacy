# WorthMeter release-readiness review

Reviewed December 14, 2026 (Pacific time) for [issue #15](https://github.com/deividas-strole/worthmeter/issues/15) at commit `6894e1fe0fa39639838533677b77af839e1c5080`. API responses use UTC for their as-of date. The review used the local development backend, official source data, deterministic tests, and previously confirmed Expo Go checks. Production hosting, Google Play settings, and a signed Android build were outside this review.

**Release recommendation: hold public release.** The historical rows sampled below, the Treasury observation, and the independent DCF example passed. WorthMeter still needs an approved path to verified valuations for real issuers, verified public API controls, and a privacy disclosure based on the deployed system.

## Financial reconciliation

I called the local financials endpoint with each exact ticker and CIK, located the reporting period by its dates, and compared the API amounts against the fiscal 2025 comparative columns of the 2026 filings identified by the API. Both input facts for each row cite the same accession. Filing amounts are in millions of USD. The table shows unscaled USD, with capex shown as an outflow magnitude.

| Issuer and CIK | Fiscal period | API filing accession | Operating cash flow | Capex | Independently calculated FCF |
| --- | --- | --- | ---: | ---: | ---: |
| Apple, `0000320193` | 2024-09-29 to 2025-09-27 | `0000320193-26-000026` | 111,482,000,000 | 12,715,000,000 | 98,767,000,000 |
| Microsoft, `0000789019` | 2024-07-01 to 2025-06-30 | `0001193125-26-323660` | 136,162,000,000 | 64,551,000,000 | 71,611,000,000 |

Operating cash flow minus capex matched `reportedFreeCashFlow.amount` for both rows. The live response contained 10 periods for Apple and six for Microsoft. Both included a `MISSING_FILING_CONTEXT` warning for one or more observations. Microsoft also reported incomplete annual data as an eligibility reason. The reconciliation verifies the two selected rows. [Apple 2026 Form 10-K](https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/aapl-20260926.htm) · [Microsoft 2026 Form 10-K](https://www.sec.gov/Archives/edgar/data/789019/000119312526323660/msft-20260630.htm)

### Financing, shares, and classes

- **Apple.** For fiscal 2025 the cash-flow statement shows $4,481 million in term debt proceeds, $10,932 million in term debt repayments, and a separate $2,032 million net commercial-paper repayment. The fiscal 2025 cover page reports 14,776,353,000 shares as of October 17, 2025. [2026 cash-flow statement](https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/aapl-20260926.htm) · [2025 cover page](https://www.sec.gov/Archives/edgar/data/320193/000032019325000079/aapl-20250927.htm)
- **Microsoft.** For fiscal 2025 the cash-flow statement shows no proceeds on the debt issuance line, $3,216 million in repayments, and a separate $5,746 million net repayment for debt maturing in 90 days or less. The fiscal 2025 cover page reports 7,433,166,379 shares as of July 24, 2025. [2026 cash-flow statement](https://www.sec.gov/Archives/edgar/data/789019/000119312526323660/msft-20260630.htm) · [2025 cover page](https://www.sec.gov/Archives/edgar/data/789019/000095017025100235/msft-20250630.htm)
- These are dated disclosures. Financing classification and overlap still need a review over all relevant periods, and current shares need listing, recency, and corporate-action checks. The API withheld FCFE for the sampled rows and returned null verified shares and valuation inputs for both issuers. No real-company intrinsic value was computed.
- **Alphabet share-class check.** The SEC filing identifies separate Class A, B, and C shares. The live API resolved GOOGL and GOOG separately with the same CIK `0001652044`, retained three annual rows for each, and returned `supported: false` with null valuation inputs for both. Both listings were `UNVERIFIED`. The test confirms the current withholding behavior. Explicit multi-class classification still depends on trusted listing evidence. [Alphabet 2025 Form 10-K](https://www.sec.gov/Archives/edgar/data/1652044/000165204426000018/goog-20251231.htm)

### Treasury and independent DCF

The local rate endpoint returned **4.86% for December 14, 2026**. The date and **10 Yr** value matched Treasury's independent CSV representation of the published table. The rate remains informational. [Official 2026 CSV](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all?type=daily_treasury_yield_curve&field_tdr_date_value=2026&page&_format=csv)

I used Python `Decimal` at 60-digit precision to evaluate the approved five-year model separately from the TypeScript implementation. For each year `n`, I calculated `82,000,000 * (1 + g)^n / (1 + r)^n`. I calculated the discounted terminal amount as `82,000,000 * (1 + g)^5 * (1 + gt) / ((r - gt) * (1 + r)^5)`, then divided the sum of both present-value components by 10 million shares. Terminal growth was 2.5% in every scenario.

| Fictional EXMP scenario | Growth | Cost of equity | Forecast PV, USD millions | Terminal PV, USD millions | USD per share |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bear | 1% | 12% | 303.90 | 527.63 | 83.15 |
| Base | 3% | 10% | 338.06 | 806.68 | 114.47 |
| Bull | 5% | 8% | 377.07 | 1,327.40 | 170.45 |

All three agreed with the engine's displayed estimates. Figures in the table are rounded after calculation. [Approved model](valuation-methodology.md) · [Fictional inputs](design/financial-fixture.md)

## Build and resilience evidence

| Check | Result |
| --- | --- |
| Backend `.\mvnw.cmd --batch-mode verify`, JDK 21 | **53 tests passed, build succeeded** in an isolated copy of the reviewed commit's backend. The first workspace run passed all tests but failed during repackaging because the preview held the workspace JAR open. I restored the generated artifact from the verified build and restarted the temporary preview. |
| Mobile `npm.cmd --prefix mobile test` | **28 passed**. Existing tests cover missing, zero and negative inputs, stale shares, invalid scenarios, exact decimal strings, and provenance. |
| Mobile `npm.cmd --prefix mobile run typecheck` and `npm.cmd --prefix mobile run export:android` | **Passed**. Expo generated the Android bundle. Signed native package and store testing remain release work. |
| Isolated packaged API smoke check | Health returned HTTP 200. Search with `limit=51` returned HTTP 400 and `INVALID_LIMIT`. |
| Backend deterministic error and financial tests | Verified complete and partial restatements, unsupported listing evidence, conflicting shares, period gaps, provider timeout/throttle handling, expired-cache withholding, and invalid responses without upstream body leakage. Failures were simulated in fixtures. |
| Prior physical Android evidence | The owner confirmed company search and navigation, the Apple historical chart and table, fictional valuation updates and reset, opening a live SEC filing, glossary use, and offline Learn. Those checks used Expo Go. [Search](https://github.com/deividas-strole/worthmeter/issues/12#issuecomment-7724779334) · [Valuation](https://github.com/deividas-strole/worthmeter/issues/13#issuecomment-7725548124) · [Learn and sources](https://github.com/deividas-strole/worthmeter/issues/14#issuecomment-7726077867) |

## Privacy, source terms, and security

| Data or control | Observed behavior and release implication |
| --- | --- |
| Mobile storage | AsyncStorage persists appearance and up to five recent company names, tickers and CIKs. Settings can clear recent entries. Active financial data and scenario assumptions are scoped to the current in-memory company session. Check behavior under backup and restore using the signed build. |
| Network flow | The app sends search text and selected ticker/CIK to the configured WorthMeter API. The backend uses its outbound SEC contact and fixed SEC/Treasury feeds. Assumption edits stay on-device. Opening an official source hands control to the browser. The Expo public environment variable contains an API origin. Keep contact details and credentials server-side. |
| App logging and privacy | The reviewed app code has no account, ads, analytics SDK integration, or app-managed crash reporting. The API error handler emits a request ID and exception class for unexpected errors and sends a generic public response. Hosting, reverse-proxy, and CDN logs can collect IP addresses or query strings. Actual configuration, access, retention, and platform behavior require deployed and signed-build verification. |
| Public abuse controls | The backend validates query length, result limits, ticker and CIK, applies bounded caches and upstream timeouts, and respects retry cooldowns. SEC requests are spaced at least 200 ms per running instance. The SEC publishes an aggregate ceiling of 10 requests per second per user across machines. Multiple instances need coordinated limits. A WorthMeter public ingress quota remains unconfigured. [SEC fair access](https://www.sec.gov/about/developer-resources) · [API cache and traffic policy](api-specification.md#caching-freshness-and-public-traffic-limits) |
| Attribution and provider terms | Reviewed the SEC reuse guidance, Treasury site and privacy notices, and Treasury seal guidance against the app's source screens. WorthMeter identifies the agencies, links to official sources, shows dates, and disclaims endorsement. Continue to use source names and links without agency seals or third-party artwork. [SEC webmaster FAQ](https://www.sec.gov/about/webmaster-frequently-asked-questions) · [Treasury site notices](https://home.treasury.gov/subfooter/site-policies-and-notices) · [Treasury seal guidance](https://home.treasury.gov/about/general-information/orders-and-directives/td73-04) |
| Secrets and local files | A local filename and credential-pattern scan covered 122 tracked paths and 192 unique blobs reachable from local Git refs, including 184 text blobs. It found no matching sensitive filenames or credential signatures. This targeted scan did not cover unreachable history, CI secret stores, production environment values, or arbitrary credentials. Build exports, Node modules, and local environment files are ignored. |
| Dependency advisories | `npm.cmd --prefix mobile audit --omit=dev --json` reported six moderate package entries and no high or critical entries. The two chains were Expo fingerprinting through minimatch, and SVG selector parsing through css-select and css-what. The charts construct SVG elements in code. The exact Maven versions in all 34 packaged libraries were checked against OSV with no matching entries returned. Registry results are a point-in-time check and do not cover the JDK image or operating system. [minimatch notices](https://github.com/advisories/GHSA-g3hv-75wg-m249) · [minimatch follow-up](https://github.com/advisories/GHSA-c859-jr93-m5j4) · [css-what notices](https://github.com/advisories/GHSA-4x64-245j-54h4) · [css-what follow-up](https://github.com/advisories/GHSA-2xp8-p559-r942) · [css-what follow-up](https://github.com/advisories/GHSA-9j36-46c5-8qff) |

## Findings and release gates

| Severity | Finding | Proposed owner or follow-up | Evidence needed |
| --- | --- | --- | --- |
| Release blocker | No production evidence provider and no independently reconciled live valuation producing an eligible result | Product owner and backend maintainer, separate approval before public release | Choose a reviewed coverage approach, reconcile current filing, financing, share basis and corporate-action evidence, then reproduce live inputs and an independent per-share calculation for a supported issuer. Retest explicit multi-class exclusion with the chosen evidence source. |
| Release blocker | Public ingress controls and aggregate upstream request budget have yet to be verified | #16 | HTTPS, tested request limits and recovery using a controlled environment, upstream budget across instances, and reviewed sanitized logs. |
| Release blocker | Privacy disclosures depend on production data handling | #16 and #17 | Confirm what data is collected or retained at each layer, access and retention settings, and signed-app behavior. Use those observations in the published policy and store declarations. |
| Medium | Six moderate npm advisory entries and dependency review limited to the checked artifact versions | Maintainers before #17 signing | Recheck the actual release dependency set and decide whether to update or accept applicable advisories. Include JDK and base image checks for #16. |
| Medium | Expo Go verification covers selected flows | #17 and #18 | Signed Android build checks including TalkBack, large text, navigation, offline and expired-data behavior, privacy and source links. |

This review records evidence and gaps for the product owner. Runtime changes, production deployment, and publication each require their own approval.
