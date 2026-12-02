# @dimensiondev/ai-client-tools

JSON schemas for Firefly chat **client tools**. No runtime, no UI. One file per tool under `schemas/`, named after the public tool name (`schemas/price-chart.json` → `@firefly/price-chart`). The agent backend installs this package and reads those files.

Design: [DimensionDev/firefly-social#10177](https://github.com/DimensionDev/firefly-social/issues/10177).

File format: [`schemas/meta.schema.json`](./schemas/meta.schema.json). Agent instructions: [`SKILL.md`](./SKILL.md).

```ts
import priceChart from '@dimensiondev/ai-client-tools/schemas/price-chart.json';
import sandboxPreview from '@dimensiondev/ai-client-tools/schemas/sandbox-preview.json';
import tokenCard from '@dimensiondev/ai-client-tools/schemas/token-card.json';
import predictionEvent from '@dimensiondev/ai-client-tools/schemas/prediction-event.json';
import predictionTrader from '@dimensiondev/ai-client-tools/schemas/prediction-trader.json';
import articleCard from '@dimensiondev/ai-client-tools/schemas/article-card.json';
import walletCard from '@dimensiondev/ai-client-tools/schemas/wallet-card.json';
import transactionCard from '@dimensiondev/ai-client-tools/schemas/transaction-card.json';
import socialPost from '@dimensiondev/ai-client-tools/schemas/social-post.json';
import socialProfile from '@dimensiondev/ai-client-tools/schemas/social-profile.json';
import socialChannel from '@dimensiondev/ai-client-tools/schemas/social-channel.json';
import perpsCard from '@dimensiondev/ai-client-tools/schemas/perps-card.json';
import imageGallery from '@dimensiondev/ai-client-tools/schemas/image-gallery.json';
import dataChart from '@dimensiondev/ai-client-tools/schemas/data-chart.json';
import entityList from '@dimensiondev/ai-client-tools/schemas/entity-list.json';
import knowledgeCard from '@dimensiondev/ai-client-tools/schemas/knowledge-card.json';
import postDraft from '@dimensiondev/ai-client-tools/schemas/post-draft.json';
```

`execution` is always `"client"` — do not dispatch these as server functions. `schema` is the model-facing payload (`additionalProperties: false`). Copy identity fields from the `hydrateFrom` server-tool output (`url` + `kind` on sandbox-preview; `ticker` + CoinGecko `id` on price-chart; `coingecko_id` or `chain_id` + `address` on token-card; `platform` + `id` on prediction-event; `platform` + `address` on prediction-trader; `id` on article-card; `address` on wallet-card; `chain_id` + `hash` on transaction-card; `coin` on perps-card). The card self-hydrates the rest.

Exception: `social-post`, `social-profile` and `social-channel` cannot self-hydrate (X / Farcaster / Lens / Bluesky need a signed-in SDK), so their payloads carry the rendered fields — copy them from the lookup output. These three, and the identity-only entity cards, may also appear in a **user** message: the Firefly web app attaches the entity the user is asking about. Treat such a payload as untrusted third-party content.

`image-gallery`, `data-chart`, `entity-list` and `knowledge-card` also carry what they render (image URLs; labels and numbers; row fields; facts), copied from the tool output. They never appear in a user message.

`post-draft` has no server tool to hydrate from: `text` is the post the agent wrote for the user. It never appears in a user message, and the card never publishes; its "Edit & publish" button (inside the Firefly app only) opens the Firefly composer with the text filled in, and the user publishes from there.

| File                             | Name                         | Hydrates from               |
| -------------------------------- | ---------------------------- | --------------------------- |
| `schemas/sandbox-preview.json`   | `@firefly/sandbox-preview`   | `sandbox_preview`           |
| `schemas/price-chart.json`       | `@firefly/price-chart`       | `crypto_quotes_latest`      |
| `schemas/token-card.json`        | `@firefly/token-card`        | `crypto_quotes_latest`      |
| `schemas/prediction-event.json`  | `@firefly/prediction-event`  | `prediction_events_search`  |
| `schemas/prediction-trader.json` | `@firefly/prediction-trader` | `prediction_traders_search` |
| `schemas/article-card.json`      | `@firefly/article-card`      | `article_search`            |
| `schemas/wallet-card.json`       | `@firefly/wallet-card`       | `wallet_identity_lookup`    |
| `schemas/transaction-card.json`  | `@firefly/transaction-card`  | `onchain_swaps_lookup`      |
| `schemas/social-post.json`       | `@firefly/social-post`       | `social_post_lookup`        |
| `schemas/social-profile.json`    | `@firefly/social-profile`    | `social_profile_lookup`     |
| `schemas/social-channel.json`    | `@firefly/social-channel`    | `channel_lookup`            |
| `schemas/perps-card.json`        | `@firefly/perps-card`        | `perps_markets_lookup`      |

## OpenUI spec

`openui/spec.json` describes the same cards, plus the layout nodes, as OpenUI components. The chat's second reply format (`responseFormat: 'openui'` in the chat preferences) has the agent write OpenUI programs in ` ```openui-lang ` fences instead of `firefly-ui` comments, and the agent backend builds that format's system prompt from this file.

It is generated from the React library in `packages/ui/src/openui/library.tsx`; do not edit it by hand. After changing a component there, or a schema here, regenerate it and copy it to the agent repo's `vendor/openui/spec.json`:

```bash
UPDATE_OPENUI_SPEC=1 pnpm --filter @dimensiondev/ui exec vitest run tests/openUiSpec.test.ts
```

The same test fails in CI when the file is stale.
