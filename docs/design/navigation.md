# Navigation and user journeys

Approved Stage 6: Research-first, three top-level destinations Research / Learn / Settings. Research is launch destination after dark splash, no mandatory onboarding. Grouped list search results and dedicated company detail screens, not nested tab bars.

```mermaid
flowchart TD
  Launch --> Research
  Research --> Search[Search results]
  Research --> Overview[Company overview via recent research]
  Search --> Overview
  Overview --> Financials[Historical financials]
  Financials --> Period[Annual period details]
  Overview --> Calculator[DCF calculator]
  Calculator --> Results[Valuation results]
  Results --> Calculator
  Overview --> Sources[Company sources]
  Financials --> Sources
  Results --> Sources
  Learn --> Article[Educational articles / glossary / example]
  Settings --> Preferences[Appearance / recent research]
  Settings --> About[About / support / licenses / privacy]
  Settings --> Article
  Calculator --> Article
  Results --> Article
```

Bottom navigation visible only at three root screens. Detail screens have visible Back arrow and native Android back behavior; preserve originating screen, search query/results/scroll, company identity, current assumptions, selected scenario and financial snapshot when navigating. Back from contextual educational content or external source restores origin. Theme changes retain state. Selecting a different issuer/listing starts defaults for a new session; repeat opening within current session preserves assumptions as appropriate. New session on restart unless explicitly approved otherwise; do not persist valuation estimates. Store up to five recent company identifiers (ticker + CIK and display name) locally, MRU order, deduplicate on both identifiers; confirmed Clear history updates Research and Settings without resetting active session or theme. Recent entries reopen the current financial information, not a saved estimate. Back at root follows Android behavior. Navigation package/route structure not yet chosen; native stack and bottom tabs are candidate implementation, not approved dependencies.

Journeys: (1) launch → search → choose exact issuer → overview → calculator → results → adjust assumptions; (2) overview → financials → selected period → source; (3) Learn → independent topic, method, glossary, example; (4) unsupported/ineligible overview → explanation and available financial facts, no fabricated estimate; (5) offline → local education, local prefs, valid active snapshot only; (6) ambiguous ticker → candidate CIK selection → retry exact ticker + CIK. Avoid resetting search or assumptions on retry. No account, watchlist or portfolio flows.
