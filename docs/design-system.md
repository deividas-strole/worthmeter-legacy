# WorthMeter design system

**Issue #19 | Approved design handoff v1.0 | December 14, 2026**

The product owner approved all 15 design stages and authorized the documentation import. This handoff specifies the UI for future implementation. The [requirements](requirements.md), [valuation methodology](valuation-methodology.md), [API specification](api-specification.md), [project instructions](../AGENTS.md), and [valuation engine](../mobile/src/valuation/dcf.ts) govern implementation. Resolve any conflicts with the product owner.

## Identity

WorthMeter: Stock Fair Value; Deividas Strole | Lake Apps. Modern Financial Intelligence combines modern fintech, analyst precision and Nordic simplicity. Refined Flat components: restrained borders, moderate corners, minimal shadows. Logo #2: three candlesticks inside a blue-to-teal gauge, separate needle; dark launcher icon and dark splash. Use approved brand board, not alternative one-candle concepts. Home copy: “Explore company financials and estimate the fair value of a stock.” Free, educational, Android-first, no account, ads, subscriptions, live market quotes or advice. Primary output is estimated USD fair value per share, not company price or a trading signal.

## Brand palette

| Token | Hex |
|---|---|
| Midnight navy | #0F172A |
| Royal blue | #2563EB |
| Intelligence teal | #14B8A6 |
| Soft mint | #A7F3D0 |
| Cloud slate | #F1F5F9 |
| Steel gray | #64748B |
| White | #FFFFFF |

Brand gradient #2563EB → #14B8A6 for logo, splash and promotional branding. Solid functional UI colors; gauge gradient is a separately approved visualization. Default appearance follows system, with local light/dark overrides. Splash remains dark.

## Semantic tokens

| Role | Light | Dark |
|---|---|---|
| App background | #F1F5F9 | #0F172A |
| Card | #FFFFFF | #1E293B |
| Secondary surface | #E2E8F0 | #334155 |
| Primary text | #0F172A | #F8FAFC |
| Secondary text | #475569 | #94A3B8 |
| Primary action | #2563EB | #60A5FA |
| Text on primary | #FFFFFF | #0F172A |
| Interactive teal | #0F766E | #2DD4BF |
| Text link | #1D4ED8 | #60A5FA |
| Decorative border | #E2E8F0 | #334155 |
| Input outline | #64748B | #64748B |
| Focus | #2563EB | #60A5FA |
| Success | #166534 | #86EFAC |
| Warning | #92400E | #FCD34D |
| Error | #B91C1C | #FCA5A5 |
| Information | #1D4ED8 | #93C5FD |
| Bear | #475569 | #94A3B8 |
| Base | #2563EB | #60A5FA |
| Bull | #0F766E | #2DD4BF |
| Operating cash flow | #2563EB | #60A5FA |
| Capex | #64748B | #94A3B8 |
| Historical FCF | #0F766E | #2DD4BF |
| Estimated historical FCFE | #1D4ED8 | #93C5FD |
| Forecast FCFE | #7C3AED | #C4B5FD |

Red and green are status colors, never buy/sell indicators. Purple forecast styling includes dashed lines and explicit labels; blue bars may represent discounted projected cash flows with legend. Net borrowing neutral slate; labels disambiguate. Secondary fills/tints for notices and selected rows require final contrast validation. Input outline on dark secondary surface is insufficient; place inputs on primary card surface or use a separately contrast-verified outline. Brand teal on white is decorative only. No contrast compliance claim until screens tested.

## Typography

Inter locally bundled, weights 400/500/600/700; platform fallback. Respect OS font scaling; tabular numbers and right-aligned numeric tables. Do not bundle font files from this package; source and license them during implementation.

| Style | Size sp | Line height sp | Weight |
|---|---:|---:|---:|
| Display | 40 | 48 | 700 |
| Metric large | 32 | 40 | 600 |
| Heading 1 | 28 | 36 | 700 |
| Heading 2 | 22 | 28 | 600 |
| Heading 3 | 18 | 24 | 600 |
| Body large | 16 | 24 | 400 |
| Body medium | 14 | 20 | 400 |
| Body small | 12 | 16 | 400 |
| Label | 14 | 20 | 500 |
| Button | 16 | 24 | 600 |
| Navigation | 12 | 16 | 500 |
| Chart axis | 12 | 16 | 400 |
| Financial table | 14 | 20 | 500 |
| Ticker | 14 | 20 | 600 |

Use larger headings for company identity and display 40 for primary valuation. At large font sizes wrap/reflow rather than clip; 12 sp reserved for secondary captions, axes and navigation. No thin fonts or long uppercase copy.

## Layout and components

Spacing (dp): 4, 8, 12, 16, 20, 24, 32, 48, 64. Screen margins 16, cards padded 16, card gaps 16, section gaps 24. Radii: 4 status labels; 8 inputs; 12 buttons/cards; 16 valuation cards/dialogs/sheets. Buttons/inputs 52 dp minimum normal height; interactive targets at least 48×48 dp; grow as text scales. Lucide outline icons, 16 small / 20 inline / 24 navigation, stroke 2. Navigation height 64 dp plus insets, may grow. Use light/dark tokens, safe areas and keyboard-aware scroll. No rigid device dimensions.

Financial format: $114.47 per share, $82.00M, $12.45B, $125.50K, full $82,000,000 in details, shares 10,000,000; rates 3.0%, Treasury 4.25%; negative −$12.50M; observed zero $0.00; missing — with explanation. Explicit currency/units; actual fiscal periods and dated facts. Preserve exact decimal strings and unrounded engine arithmetic; no conversion to JS Number for financial calculation or exact display. Display compact values only where appropriate. Reported FCF means derived from reported CFO and capex, not necessarily a separately reported SEC fact.

## Design references

- [Brand identity](design/brand-identity.md)
- [Navigation and journeys](design/navigation.md)
- [Screen specifications](design/screen-specifications.md)
- [Component specifications](design/component-specifications.md)
- [Accessibility and states](design/accessibility.md)
- [Financial fixture and checks](design/financial-fixture.md)
- [Decisions and issue mapping](design/design-decisions.md)
- [Static visual screen board](design/mockups/screen-board.html)

The brand board captures the approved concept. The screen board reconstructs the approved screen decisions and retains its original Stage 15 review caption. Production artwork, native components, device testing, and release policy belong to later work.
