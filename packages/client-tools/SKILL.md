---
name: firefly-client-tools
description: >
    Use Firefly chat client-tool JSON schemas and emit markdown so the
    frontend can mount UI (price charts, sandbox previews). Apply when
    showing inline widgets in a reply, injecting @dimensiondev/client-tools
    into an agent, adding a new client-tool JSON file, or writing
    @firefly/price-chart / @firefly/sandbox-preview comments.
---

# Firefly client tools

This package is a **JSON catalog**, not an SDK. The chat client owns the components. You (the agent) fill a schema-valid payload and emit markdown. You never call a client tool as a server function.

Closed catalog. Unknown `@firefly/…` names are ignored. Do not invent names.

## Load the schemas

After `@dimensiondev/client-tools` is installed, each public tool is one JSON file in `schemas/`, named after the tool id without the `@firefly/` prefix:

| File                              | `name`                       | Call this server tool first |
| --------------------------------- | ---------------------------- | --------------------------- |
| `schemas/sandbox-preview.json`    | `@firefly/sandbox-preview`   | `sandbox_preview`           |
| `schemas/price-chart.json`        | `@firefly/price-chart`       | `crypto_quotes_latest`      |
| `schemas/token-card.json`         | `@firefly/token-card`        | `crypto_quotes_latest`      |
| `schemas/prediction-event.json`   | `@firefly/prediction-event`  | `prediction_events_search`  |
| `schemas/prediction-trader.json`  | `@firefly/prediction-trader` | `prediction_traders_search` |
| `schemas/article-card.json`       | `@firefly/article-card`      | `article_search`            |
| `schemas/wallet-card.json`        | `@firefly/wallet-card`       | `wallet_identity_lookup`    |
| `schemas/transaction-card.json`   | `@firefly/transaction-card`  | `onchain_swaps_lookup`      |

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

Envelope format: `schemas/meta.schema.json`. When listing tools, skip `package.json` and `meta.schema.json`.

Each file has:

- `name` — fence info-string; must match `@firefly/<filename without .json>`
- `description` — when to emit
- `execution` — always `"client"`; **do not dispatch**
- `hydrateFrom` — server tools whose `output` fills the widget
- `schema` — JSON Schema 2020-12 for the **payload you put in the fence**. Closed object (`additionalProperties: false`)

## Server vs client

|             | Server tool                      | Client tool                                        |
| ----------- | -------------------------------- | -------------------------------------------------- |
| Name        | `snake_case` (`sandbox_preview`) | `@firefly/kebab-case` (`@firefly/sandbox-preview`) |
| You         | Call it; get data                | Emit markdown; client renders                      |
| `execution` | (normal)                         | `"client"`                                         |

`ref` in the payload is the server `toolCallId`. Copy render fields (`url`, `kind`, …) from that call’s `output`. Do not invent them.

## Use a schema (show UI)

1. Call a server tool listed in `hydrateFrom`. Wait until it is `output-available`.
2. Write the user-facing sentence first (price, conclusion, “the page is ready”).
3. Emit **one** `firefly-ui` HTML comment (see below). Fence info-string = `name`. Body = JSON that satisfies `schema`.
4. Continue the reply after the comment.

Cap **4** client-tool comments per turn. Invalid JSON, extra keys, or an unknown `name` → the client renders nothing. Prefer omit over a bad comment.

### Payload rules

- Only properties listed on that file’s `schema`. Omit unused optionals.
- `schemaVersion` defaults to `1`; omit it unless you must pin a version.
- `ref` is required when this turn has more than one matching `hydrateFrom` call. If there is exactly one successful call, you may omit `ref`.
- JSON must not contain `--` (HTML comments cannot).
- Copy render fields from the server tool output (`url` + `kind`; `ticker` + CoinGecko `id`). Do not invent a URL or an `id`.

## Markdown the frontend parses

Unsupported clients skip HTML comments, so they never see the JSON. Supporting clients extract the inner fence and mount the component **in place of the comment**.

Canonical — one fence per comment, comment in a `text` part, after the sentence it supports (not inside the tool-call fold):

````markdown
Lead sentence.

<!-- firefly-ui
```@firefly/price-chart
{"ticker":"ETH","id":"ethereum","range":"7d","ref":"<toolCallId>"}
```
-->

Interpretation.
````

Rules:

- First token after `<!--` is exactly `firefly-ui`.
- Info-string is the catalog `name`, exact match, lowercase.
- Body is one JSON object (or `{}`). Compact JSON is fine.
- Do not emit a bare ` ```@firefly/… ` fence outside the comment.
- Do not emit un-namespaced fences (`chart`, `preview`).

### `@firefly/sandbox-preview`

After `sandbox_preview` succeeds, copy its https `url` and set `kind` from the pathname (`html` | `pdf` | `markdown` | `external`). The frontend cannot render without `url` and `kind`.

````markdown
The landing page is ready.

<!-- firefly-ui
```@firefly/sandbox-preview
{"url":"https://example.vercel.run/index.html","kind":"html","ref":"<sandbox_preview toolCallId>"}
```
-->
````

Do not invent a URL the server tool did not return. `kind`: `html` for `.html`/`.htm` or no extension; `pdf` for `.pdf`; `markdown` for `.md`/`.markdown`; `external` for anything else.

### `@firefly/price-chart`

After `crypto_quotes_latest` succeeds. The frontend cannot tell Bitcoin from Ether without identity fields:

- `ticker` — display symbol (`BTC`, `ETH`). Not unique.
- `id` — **CoinGecko coin id** (`bitcoin`, `ethereum`). Unique. Same id Firefly uses on `/token/cex/:id` and for price stats. Copy it from the quote tool; do not invent one.

`range` is `24h`, `7d`, or `30d`.

````markdown
ETH is about $3,421, up 4.2% over 7 days.

<!-- firefly-ui
```@firefly/price-chart
{"ticker":"ETH","id":"ethereum","range":"7d","ref":"<crypto_quotes_latest toolCallId>"}
```
-->

The move is mostly ETF flow.
````

Never put series points or prices in the payload. Bitcoin is `{"ticker":"BTC","id":"bitcoin"}`, not `id: "btc"`.

### `@firefly/token-card`

Compact token stat card — logo, name, ticker, price, 24h change, market cap, 24h volume, linking to the Firefly token detail page. No chart; emit `@firefly/price-chart` when the user wants the series. After `crypto_quotes_latest` succeeds, send **one** identity path:

- CEX (listed coin): `coingecko_id` — the CoinGecko coin id, same value as `@firefly/price-chart`'s `id` and Firefly's `/token/cex/:id`. Bitcoin is `bitcoin`, Ether is `ethereum`.
- DEX (on-chain token): `chain_id` (EVM chain id) **and** `address` (contract address).

Send one path, not both. Optional `symbol` is a display fallback shown only until the API responds. The card fetches `/v2/token/single_token` or `/v1/dex/coin/detail` itself — never put price, market cap, or other market data in the payload.

````markdown
ETH is trading around $3,421, up about 2% on the day.

<!-- firefly-ui
```@firefly/token-card
{"coingecko_id":"ethereum","ref":"<crypto_quotes_latest toolCallId>"}
```
-->
````

DEX token: `{"chain_id":8453,"address":"0x4200000000000000000000000000000000000006"}`.

### `@firefly/prediction-event`

Compact prediction-market event card — title, image, end date, total volume, and the top outcomes with their odds, linking to the Firefly event page. After `prediction_events_search` (or any prediction lookup) succeeds, copy `platform` and `id`:

- `platform` — `polymarket` or `opinion`.
- `id` — the Polymarket event **slug** (`will-trump-win-the-2024-election`) or the Opinion numeric **topic id**. Same value as `/polymarket/event/:id` and `/opinion/event/:id`.
- `multi` — set `true` when the event is a candidate field of several sub-markets rather than one Yes/No question. It picks the multi-market lookup and the `?type=multi` deep link.

The card fetches `/v1/polymarket/event/detail` or `/v1/opinion/market/detail` itself — never put outcomes, prices, or volume in the payload. Do not guess a slug.

````markdown
The market gives it about a 62% chance.

<!-- firefly-ui
```@firefly/prediction-event
{"platform":"polymarket","id":"will-it-rain-in-nyc-today","ref":"<prediction_events_search toolCallId>"}
```
-->
````

### `@firefly/prediction-trader`

Compact prediction-market trader card — avatar, name, wallet, all-time PnL, and win rate (Polymarket) or lifetime volume (Opinion), linking to the Firefly trader profile. After a prediction trader lookup succeeds, copy `platform` (`polymarket` | `opinion`) and `address` (the trader's `0x…` wallet, same value as `/polymarket/profile/:address` and `/opinion/profile/:address`).

The card fetches `/v1/polymarket/profile/info` or `/v1/bets/portfolio` itself — never put PnL, win rate, or volume in the payload. Do not guess an address.

````markdown
This wallet is up about $48k on Polymarket this year.

<!-- firefly-ui
```@firefly/prediction-trader
{"platform":"polymarket","address":"0x1234abcd1234abcd1234abcd1234abcd1234abcd","ref":"<lookup toolCallId>"}
```
-->
````

### `@firefly/article-card`

Compact article card — cover, title, author, source platform, and a short excerpt, linking to the Firefly article page. After an article lookup succeeds, copy `id` (the Firefly article id, same value as `/article/:id`).

The card fetches `/v1/article/contents_by_ids` itself and derives the excerpt — never put the title, body, or author in the payload. Do not guess an id.

````markdown
Here’s the piece it’s based on.

<!-- firefly-ui
```@firefly/article-card
{"id":"<article id>","ref":"<article_search toolCallId>"}
```
-->
````

### `@firefly/wallet-card`

Compact wallet identity card — avatar, name, address, net worth, and which social platforms the wallet is linked to, linking to the Firefly wallet profile. After a wallet lookup succeeds, copy `address` — a 0x EVM address (40 hex) or a base58 Solana address. **Resolve an ENS / SNS name to its address first.**

The card fetches `/v2/wallet/profileinfo` (plus the DeBank net-worth proxy for EVM) itself — never put the name, socials, or balance in the payload.

````markdown
This wallet belongs to a well-known builder.

<!-- firefly-ui
```@firefly/wallet-card
{"address":"0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045","ref":"<wallet_identity_lookup toolCallId>"}
```
-->
````

### `@firefly/transaction-card`

Compact on-chain swap card — from-token and to-token with amounts, the DEX, time, and status, linking to the Firefly transaction page. Currently covers **swaps only**. After a swap lookup succeeds, copy `chain_id` (EVM chain id) and `hash` (the 0x transaction hash, same value as `/tx/:chain_id/:hash`).

The card fetches `/v1/swap/detail` itself — never put token amounts or the DEX in the payload. Do not guess a hash.

````markdown
Here’s the swap.

<!-- firefly-ui
```@firefly/transaction-card
{"chain_id":1,"hash":"0x5eee8b6e11e9aca63f45c3703a8294b5993930d65f47aaa9669777c28d969f1b","ref":"<onchain_swaps_lookup toolCallId>"}
```
-->
````

## Add a new schema file

Only when introducing a new client-owned component that already has a frontend renderer.

1. Public name: `@firefly/<kebab-case>` (one slash, lowercase, no underscores — those are server tools).
2. Create `schemas/<kebab-case>.json`. Set `"$schema": "./meta.schema.json"`.
3. Fill `name`, `description`, `schemaVersion`, `"execution": "client"`, `hydrateFrom`, and a closed `schema`.
4. `name` must equal `@firefly/` + filename without `.json`.
5. Put in `schema.properties` every field the frontend needs to render. Copy values from the `hydrateFrom` server-tool output; do not invent URLs or series.
6. Add an export in `package.json` (`./schemas/<kebab-case>.json`) and a row in this skill’s catalog table.
7. Teach the model this file; do not let it guess a name that is not in the catalog.

## Do not

- Call `@firefly/price-chart` / `@firefly/sandbox-preview` as server tools.
- Show UI just because a server tool ran (side lookups, failed calls).
- Put widgets in Worked / Explore / Market activity — they belong in the answer.
- Invent `@firefly/foo`, `@firefly/chart`, or `@firefly/sandbox_preview`.
- Dump JSON in a visible code block.
