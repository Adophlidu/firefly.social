# @dimensiondev/telemetry-dictionary

Machine-readable registry of every Firefly telemetry event name and the apps
that register it. Source of truth for the CI contract tests that keep the app
enums and the dictionary in sync (#11689, 原生 issue #11613).

- `src/dictionary.ts` is **generated** by `scripts/extract.mjs` from the app
  enums — never hand-edit it. The per-app contract tests fail CI when an enum
  and the dictionary drift apart.
- Parameter schemas stay in the apps, compiler-enforced where the `Events` map
  covers them (`apps/web/src/providers/types/Telemetry.ts`,
  `apps/wallet/src/helpers/perpsTelemetry.ts`). The dictionary covers names,
  platform attribution and cross-app rules.

## Adding an event

1. Add the member to the owning app's enum (`EventId` in
   `apps/web/src/providers/types/Telemetry.ts`, `WalletTelemetryEventId` in
   `apps/wallet/src/helpers/swap/swapAnalytics.ts`, or the campaign app's
   `Telemetry.ts`) — lowercase snake_case, `object_action_result`, at most 40
   characters (GA4 truncates longer names).
2. For a web event, also add its parameters entry to the `Events` map; for a
   wallet event that web forwards to GA, also add it to web's `EventId` and to
   `WALLET_TELEMETRY_EVENTS` in `apps/web/src/providers/telemetry/walletTelemetryEvents.ts`
   (the bridge whitelist — events missing from it are dropped).
3. Run `pnpm --filter @dimensiondev/telemetry-dictionary extract` and commit
   the regenerated dictionary with the enum change.
4. Web `perps_` events additionally need a line in the ordered Jira contract
   list in `apps/web/tests/providers/telemetry/capturePerpsEvent.test.ts`.

## Hard rules (CI-enforced by `validateTelemetryDictionary`)

- Event names are unique across the dictionary.
- `^[A-Za-z0-9_]+$` — no spaces or GA4-reserved characters.
- At most 40 characters — GA4 silently truncates longer names and BigQuery
  stores the truncated form (see `Firefly_wallet_send_recipient_change_wallet_click`).

Legacy names that predate the `snake_case` convention (`Firefly_*` clicks,
`TPSL` acronyms) are kept for historical comparability; renaming them requires
a BigQuery mapping view so funnels stay comparable across the rename.

## Platform notes

- `web` events are captured by apps/web and sent straight to GA4.
- `wallet` events travel through the iframe-bridge `wallet-telemetry` channel
  and are forwarded by apps/web — so every wallet event must also exist in
  web's `EventId` and the `WALLET_TELEMETRY_EVENTS` whitelist (tested).
- `lol-worlds-2026` is the small enum of one ended campaign in `apps/campaigns`, kept from
  when it was its own app.
- `campaigns` is one enum shared by every other campaign in `apps/campaigns`; the `activity`
  parameter tells them apart.
