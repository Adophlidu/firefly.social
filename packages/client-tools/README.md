# @dimensiondev/client-tools

JSON schemas for Firefly chat **client tools**. No runtime, no UI. One file per tool under `schemas/`, named after the public tool name (`schemas/price-chart.json` → `@firefly/price-chart`). The agent backend installs this package and reads those files.

Design: [DimensionDev/firefly-social#10177](https://github.com/DimensionDev/firefly-social/issues/10177).

File format: [`schemas/meta.schema.json`](./schemas/meta.schema.json). Agent instructions: [`SKILL.md`](./SKILL.md).

```ts
import priceChart from '@dimensiondev/client-tools/schemas/price-chart.json';
import sandboxPreview from '@dimensiondev/client-tools/schemas/sandbox-preview.json';
import tokenCard from '@dimensiondev/client-tools/schemas/token-card.json';
import predictionEvent from '@dimensiondev/client-tools/schemas/prediction-event.json';
import predictionTrader from '@dimensiondev/client-tools/schemas/prediction-trader.json';
import articleCard from '@dimensiondev/client-tools/schemas/article-card.json';
import walletCard from '@dimensiondev/client-tools/schemas/wallet-card.json';
import transactionCard from '@dimensiondev/client-tools/schemas/transaction-card.json';
```

`execution` is always `"client"` — do not dispatch these as server functions. `schema` is the model-facing payload (`additionalProperties: false`). Copy identity fields from the `hydrateFrom` server-tool output (`url` + `kind` on sandbox-preview; `ticker` + CoinGecko `id` on price-chart; `coingecko_id` or `chain_id` + `address` on token-card; `platform` + `id` on prediction-event; `platform` + `address` on prediction-trader; `id` on article-card; `address` on wallet-card; `chain_id` + `hash` on transaction-card). The card self-hydrates the rest.

| File                              | Name                          | Hydrates from               |
| --------------------------------- | ----------------------------- | --------------------------- |
| `schemas/sandbox-preview.json`    | `@firefly/sandbox-preview`    | `sandbox_preview`           |
| `schemas/price-chart.json`        | `@firefly/price-chart`        | `crypto_quotes_latest`      |
| `schemas/token-card.json`         | `@firefly/token-card`         | `crypto_quotes_latest`      |
| `schemas/prediction-event.json`   | `@firefly/prediction-event`   | `prediction_events_search`  |
| `schemas/prediction-trader.json`  | `@firefly/prediction-trader`  | `prediction_traders_search` |
| `schemas/article-card.json`       | `@firefly/article-card`       | `article_search`            |
| `schemas/wallet-card.json`        | `@firefly/wallet-card`        | `wallet_identity_lookup`    |
| `schemas/transaction-card.json`   | `@firefly/transaction-card`   | `onchain_swaps_lookup`      |
