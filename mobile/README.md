# WorthMeter Mobile

React Native, Expo and TypeScript application, targeting Android first.

Planned features:
- Company ticker search.
- Historical free cash flow chart.
- Bear, base and bull DCF valuation estimates.
- Interactive growth, discount and terminal growth assumptions.
- Methodology, sources and educational disclaimer.

The on-device DCF engine lives in [src/valuation](src/valuation). The project uses Expo SDK 58, strict TypeScript, Node.js 24 and npm 11.

## Local setup

From this directory:

```powershell
npm ci
npm test
npm run typecheck
npm run export:android
npm start
```

Scan the QR code with a compatible Expo Go installation on Android. If an Android emulator is configured and available, press `a` in the Expo terminal. The export command checks the JavaScript bundle. A local native build requires the Android SDK platform and build tools for the selected Expo SDK.

## Verify Research on an Android phone

1. Start the backend in IntelliJ with `WORTHMETER_SEC_USER_AGENT` set as described in the [backend README](../backend/README.md).
2. Connect the phone and development computer to the same network. Open `http://<computer-LAN-IP>:8080/api/v1/health` in the phone browser and confirm it returns `{"status":"UP"}`. The phone needs the computer's reachable address. If it cannot connect, check the backend bind address and whether the OS firewall allows your authorized development traffic.
3. Set the public API origin before launching Expo. From `mobile/` in PowerShell:

   ```powershell
   $env:EXPO_PUBLIC_API_BASE_URL = 'http://192.168.1.50:8080'
   npm start
   ```

   Replace the example address with your computer's LAN address. Use an HTTPS origin for production. Keep the SEC contact and credentials on the backend.
4. Scan the QR code in Expo Go. Try `AAPL` suggestions and explicit search, choose Apple Inc., and verify the name and CIK `0000320193`. Listing coverage can be unverified while company details are available. Refresh should retain the backend retrieval timestamps while the SEC feeds are cached.
5. Use Android Back to check that the previous search remains. Check that recent research and appearance survive a restart, clear history after confirmation, and try a no-match search and a disconnected request. Try TalkBack, enlarged text and both themes. Same-ticker ambiguity and alternate coverage responses are also exercised by fictional automated fixtures.

## Verify financial history and valuation

The overview loads annual financials separately from the company profile. With the live backend, open Apple and check the five-period FCF preview, then open **View historical financials**. Switch between chart and table and compare the selected period against its filing. Apple can have usable financial history with unavailable valuation inputs.

To verify the eligible valuation flow on a phone, run the fictional fixture server in a separate terminal from `mobile/`. Replace the example address with your computer's LAN address.

```powershell
node tools/financial-fixture-server.ts 192.168.1.50
```

In the Expo terminal, use the same address with port 18093, restart Expo, and reload the app. Search for `EXMP`, which is labeled fictional. Expect USD $83.15 bear, $114.47 base and $170.45 bull. Change assumptions and confirm the estimates update immediately. Switch to Advanced, edit an individual scenario, and check that switching back requests confirmation. Reset should restore the three expected estimates.

On Android, let the profile, financials, and bundle finish loading before disconnecting from Wi-Fi. Check that the loaded calculator can still recalculate and shows the offline message. Reconnect and refresh with the same fixture server started with `--expired` after the address to verify that an expired response withholds the estimate. Check TalkBack, large text, both themes and the chart's equivalent data table. Restore the live backend URL and restart Expo when finished.

Financial data remains in memory for the active company. The older SEC retrieval timestamp governs its 24-hour freshness limit. Verified shares must remain within the 180-day UTC date window. Treasury has a separate two-hour limit and does not block valuation. Refresh respects the backend's retry timing and preserves current assumptions. The app warns when retained history is expired and withholds stale estimates.

## Verify Learn and filing sources on Android

1. In the live preview, open **Learn → WorthMeter methodology**. Expand **Show calculation steps** and check that CAPM is a hypothetical example. In **Financial glossary**, search for `capex`. Open **Worked valuation example** and verify that EXMP is labeled fictional. Once the app has loaded, turn off Wi-Fi and mobile data to check that the bundled topics remain readable.
2. Reconnect and open **AAPL → View historical financials**. Select the period ending **2025-09-27**, choose **View sources for this fiscal period**, and expand **Historical free cash flow**. It should show **$98,767,000,000**, with **$111,482,000,000** in operating cash flow and **$12,715,000,000** in capex. Expand either input and open its SEC filing. When the API cites Apple’s 2026 Form 10-K, check the fiscal 2025 comparative column. Filing dates and accession numbers follow the filing selected by the backend.
3. Return from the browser and use Android Back. Check that your fiscal period and history context remain. In the fictional valuation preview, check that returning from **View valuation input sources** or **Learn WorthMeter methodology** also preserves your assumptions.
4. Check TalkBack reading order and announcements for headings, expanded disclosures, fiscal-period selection, and links. Repeat with large text and both themes. Settings links to the shared methodology, sources, disclaimer, and About screens. Support, privacy, and license destinations remain deferred.

## Valuation engine

`readValuationInputs` accepts the valuation fields from an API financials response, preserves the backend's ineligibility reasons, and validates the eligible input shape. Calculations consume the validated inputs and assumption strings in percentage points. For example, `"2.5"` becomes `0.025` for calculation. Treasury rates are informational.

The engine uses 40 significant digits of decimal arithmetic, with no intermediate cent rounding. Calculation results are plain decimal strings. The display value uses half-up rounding to two decimal places. The range uses calculation-precision values for ordering. Invalid assumptions or reversed estimates suppress the range while preserving any valid estimates.

The tests use fictional eligible inputs and independently calculated expected results. To reproduce the base case in a spreadsheet, enter $82 million as initial FCFE and 10 million as shares. Grow the cash flow by 3% each year for five years and discount each at 10%. Divide year-five FCFE times 1.025 by 0.075 to calculate terminal value. Discount it for five years at 10%, add the annual present values, and divide by shares. The result rounds to $114.47 per share.

The engine needs an eligible FCFE base and a verified, current common share count from the backend. Missing or incompatible inputs cannot produce a valuation. The app screens do not yet call the engine, so the Android export checks the current app bundle. The standalone tests exercise the engine directly.
