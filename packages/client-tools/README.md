# @dimensiondev/client-tools

JSON schemas for Firefly chat **client tools**. No runtime, no UI. One file per tool under `schemas/`, named after the public tool name (`schemas/price-chart.json` → `@firefly/price-chart`). The agent backend installs this package and reads those files.

Design: [DimensionDev/firefly-social#10177](https://github.com/DimensionDev/firefly-social/issues/10177).

File format: [`schemas/meta.schema.json`](./schemas/meta.schema.json). Agent instructions: [`SKILL.md`](./SKILL.md).

```ts
import priceChart from '@dimensiondev/client-tools/schemas/price-chart.json';
import sandboxPreview from '@dimensiondev/client-tools/schemas/sandbox-preview.json';
```

`execution` is always `"client"` — do not dispatch these as server functions. `schema` is the model-facing payload (`additionalProperties: false`). Copy render fields from the `hydrateFrom` server-tool output (`url` + `kind` on sandbox-preview; `ticker` + CoinGecko `id` on price-chart).

| File                           | Name                       | Hydrates from          |
| ------------------------------ | -------------------------- | ---------------------- |
| `schemas/sandbox-preview.json` | `@firefly/sandbox-preview` | `sandbox_preview`      |
| `schemas/price-chart.json`     | `@firefly/price-chart`     | `crypto_quotes_latest` |
