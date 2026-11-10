# Empty state audit and spec

Survey of every "nothing to show" placeholder in apps/web, apps/wallet, apps/chat, apps/dm and packages/ui (2026-11-10), and the spec the shared component should enforce. Sections 1–2 describe the state before the `refactor/empty-state-spec` branch, which applied the spec in §3–4 to every call site listed here.

## 1. What exists today

`@dimensiondev/ui/NoResultsFallback` is already the shared component (guideline: `/ui/guidelines/empty-state`), and `ListInPage` / `GridListInPage` render it through `NoResultsFallbackProps`. About 125 call sites use it, 30 more hand-roll their own block. The component only fixes the illustration; spacing and colors are left to each caller, so they drift.

Current rendering (`packages/ui/src/NoResultsFallback.tsx`):

| size         | container              | illustration  | gap to message          | message                                    | description                |
| ------------ | ---------------------- | ------------- | ----------------------- | ------------------------------------------ | -------------------------- |
| `lg` default | `py-12 text-secondary` | ghost 160×128 | `mt-3` (12px)           | `text-medium font-bold`, color `secondary` | `text-sm text-second mt-1` |
| `sm`         | `gap-3 text-second`    | ghost 80×64   | `gap-3 + mt-1.5` (18px) | `text-second`, inherits size, regular      | same                       |

## 2. Drift found

### 2.1 Vertical placement (passed through `className`)

| Override                                                               | Effective top offset       | Where                                                                                                             |
| ---------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `mt-20`                                                                | 80 + 48 = 128px            | ~35 feed/profile/bookmark/channel lists (`Activities/*`, `Profile/*`, `Posts/*`, `bookmarks/*`, ...)              |
| `md:pt-[228px] max-md:py-20`                                           | 228px desktop, 80px mobile | followers/following/mutuals, channel members/followers, notifications, events, suggested follows, following posts |
| `py-20`                                                                | 80px                       | apps/chat `ArtifactsPage`, `ChatArtifactPickerModal`                                                              |
| `mt-8`                                                                 | 32 + 48 = 80px             | wallet token / network pickers (send, deposit, swap)                                                              |
| `mt-20 !pt-14`                                                         | 80 + 56px                  | wallet `Transactions.tsx` (needs `!important` to beat the default)                                                |
| `pb-16 pt-20`                                                          | 80px                       | wallet `TabEmptyState`                                                                                            |
| `h-[478px] justify-center`, `min-h-0 grow justify-center md:h-[478px]` | centered in box            | `RedPacketModal/HistoryList`, `Compose/DraftList`, `Compose/ScheduleTaskList`                                     |
| `m-4 h-[274px]`                                                        | centered-ish               | `PredictionOpenOrders`                                                                                            |
| `position="absolute"`                                                  | centered over parent       | `Calendar/EventList`, `Calendar/NewsList`                                                                         |
| none                                                                   | 48px                       | search results, prediction category lists, settings wallets, `MarketsCurrentPositions`, `TokenTrendingList`       |

Seven different answers to "how far below the tabs does the empty state sit".

### 2.2 Gap between illustration and message

| Gap                      | How                                                           | Where                                                                                                                                                                                                                                                                                |
| ------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 12px                     | component default `mt-3`                                      | most explicit-message call sites                                                                                                                                                                                                                                                     |
| 52px                     | `mt-3` + a `<p className="mt-10">` wrapped around the message | **the default message of `ListInPage`/`GridListInPage`**, so every list that keeps the default; also `RelationContentList`, `notification-settings`, `ProjectTrendingList`, `SnapshotVotesList`, `RedPacket/HistoryList`, `TokenBookmarkList`, `FollowingPosts`, wallet `ListInPage` |
| 18px                     | `gap-3` + `mt-1.5`                                            | `size="sm"`                                                                                                                                                                                                                                                                          |
| 8px, `mt-0`              | `gap-2` + `messageClassName="mt-0 ..."`                       | wallet `TabEmptyState`                                                                                                                                                                                                                                                               |
| 12px + `mt-3` on the SVG | SVG className                                                 | `SwapTimeline`                                                                                                                                                                                                                                                                       |

So the two examples in the request differ only because one list kept the default message (52px gap) and the other passed its own (12px gap).

### 2.3 Message and description colors

Three grays are in use for the same role:

| Token            | Light                    | Used for                                                                   |
| ---------------- | ------------------------ | -------------------------------------------------------------------------- |
| `text-secondary` | `#767f8d` (blue-gray)    | `lg` message (inherited from the container)                                |
| `text-second`    | `#767676` (neutral gray) | `sm` message, every description, most hand-rolled blocks                   |
| `text-main`      | near black               | DM empty titles, `SearchNoResultsMessage` first line, `ChannelSearchPanel` |

Plus one-offs: `text-ui-v2-text-tertiary` (wallet swap picker), `text-ui-v2-text-secondary` (wallet `SelectWalletSheet`), and an inline `style={{ color: 'var(--color-second, #767676)' }}` (`SportPriceLineChart`).

Weights and sizes for the message: `text-medium font-bold` (15px), `text-sm font-bold`, `text-sm font-semibold`, `text-sm font-medium`, `text-sm` regular, `text-xs font-semibold`, `text-small uppercase`.

### 2.4 Illustration sizes

| Size                | Where                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------- |
| 160×128             | ghost default, `BetHistoryEmptyIcon` (wallet bet tabs), `SwapEmptyIcon`                       |
| 120×96              | wallet `NoDataIllustration`, `ChatHistoryEmptyIcon`, `TelegramChatsEmptyIcon`                 |
| 80×64               | `size="sm"` ghost, `BetHistoryEmptyIcon` in wallet Activities, `EmptyStatusIcon` (TweetSpace) |
| 190×50              | `ProtectedIcon` (protected X profiles)                                                        |
| 40×40 glyph         | `ArchiveIcon`, `ShareIcon`, `BookmarkIcon` (chat drawers / settings)                          |
| 24×24 glyph         | `MailIcon` (comments: "Be the first one to comment!")                                         |
| 48px circle + glyph | DM `ConversationList`, `NewMessageModal` (`bg-lightBg` round badge with `SearchIcon`)         |

### 2.5 Bugs and hacks

- `icon: null` does **not** hide the illustration: the component does `icon ?? ghost`, so `null` shows the ghost. Affects token `categories/Transactions.tsx` (3 sites) and `SwapTimeline` (non-following branch). The intent was probably "no illustration".
- `icon: <div />` is used to hide it instead (`PredictionTradeList`, `PredictionTradeTimeline`).
- Messages carry layout: `<p className="mt-10">`, `<div className="mt-1 flex flex-col gap-6">` with a button inside (`SwapTimeline`, should use `action`).
- `SearchNoResultsMessage` puts its own `mx-16`, colors and a `mt-4` description inside `message` instead of using `description`.

### 2.6 Hand-rolled blocks (no shared component)

| File                                                                                           | Message                                                   | Markup                                                                   |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------ |
| `apps/web/.../token/.../categories/Holders.tsx:150`                                            | No holders                                                | `p-8 text-sm text-second`, flex-centered                                 |
| `apps/web/.../settings/wallets/page.tsx:129`                                                   | No wallets match "{query}"                                | `py-6 text-center text-medium text-second`                               |
| `apps/web/.../settings/components/AccountCard.tsx:257`                                         | No accounts match "{query}"                               | `py-6 text-center text-medium text-second`                               |
| `apps/web/src/modals/VerifiedAddressModal/VerifiedAddressModalContent.tsx:249`                 | No verified addresses found                               | `py-8 text-center text-medium text-second`                               |
| `apps/web/src/modals/MyWalletsModal/ConnectedWallets.tsx:66, 182`                              | No connected wallet.                                      | `h-10` / `h-20 text-sm text-secondary`                                   |
| `apps/web/src/components/ChatSettingsPage.tsx:314`                                             | No tokens used this month yet.                            | `py-4 text-sm text-second`, left-aligned                                 |
| `apps/web/src/components/ChatCredentialsPanel.tsx:120`                                         | Nothing to configure here.                                | `py-6 text-center text-sm text-second`                                   |
| `apps/web/src/components/FollowingEmptyGuide/FollowingEmptyGuide.tsx:131`                      | No suggestions right now                                  | `py-6 text-center text-medium text-second`                               |
| `apps/web/src/components/Prediction/AssetPriceChart/HistoryPriceChart.tsx:263`                 | No price data.                                            | chart-height box, `text-sm font-medium text-second`                      |
| `apps/web/src/components/Prediction/PredictionMarketsPriceLineChart/PriceHistoryChart.tsx:238` | There is no data available for display.                   | chart-height box, `text-sm text-second`                                  |
| `apps/web/src/components/Prediction/Sport/SportPriceLineChart.tsx:773`                         | No chart data available                                   | chart-height box, inline `style` color                                   |
| `packages/ui/src/PriceChartCard.tsx:318`                                                       | There is no data available to display                     | `size-full text-sm text-second`                                          |
| `apps/web/src/components/Prediction/Category/PredictionCategoryPropsList.tsx:102`              | No predictions found                                      | `px-4 py-12 text-center text-sm text-second`                             |
| `apps/web/src/components/Prediction/Category/PredictionCategoryCryptoPropsList.tsx:56`         | No predictions found                                      | same                                                                     |
| `apps/web/src/components/Prediction/PredictionMarketTopHolders/PredictionTopHoldersUI.tsx:36`  | No holders found.                                         | `pl-4 pt-9 text-left text-xs font-semibold text-second`                  |
| `apps/web/src/components/Prediction/PredictionMarketOrderBook/OrderBookUI.tsx:32`              | No asks / No bids                                         | `h-10 text-sm font-semibold text-second`                                 |
| `apps/web/src/components/Compose/ChannelSearchPanel.tsx:83`                                    | There is no data available for display.                   | `h-[100px] text-sm text-main`                                            |
| `apps/web/src/components/Search/SuggestProfileList.tsx:71`                                     | No matching users                                         | `p-4 text-center text-sm font-bold` (color inherited)                    |
| `apps/web/src/components/Search/SuggestTokenList.tsx:78`                                       | No matching token                                         | same                                                                     |
| `apps/web/src/components/Perps/PerpsOrderBook.tsx:317`                                         | No order-book data.                                       | `flex-1 text-sm text-second`                                             |
| `apps/web/src/components/Perps/PerpsMarketSelector.tsx:609`                                    | No markets found                                          | `h-28 text-sm text-second`                                               |
| `apps/web/src/components/Perps/PerpsAccountPanels.tsx:103` (`EmptyState`, 3 uses)              | No open orders / positions / trading history              | `h-[120px] text-sm text-second`                                          |
| `apps/web/src/components/Posts/TweetSpace.tsx:64`                                              | This space does not exist.                                | `EmptyStatusIcon` 80×64 + `text-small font-semibold`                     |
| `apps/dm/src/components/DirectMessages/MessageThread.tsx:515`                                  | No messages yet. Say hello!                               | `py-8 text-center text-sm text-second`                                   |
| `apps/dm/src/components/DirectMessages/ConversationList.tsx:239–275`                           | No conversations found / hidden / requests / unread / yet | 48px glyph circle, `text-sm font-bold text-main` + `text-xs text-second` |
| `apps/dm/src/components/DirectMessages/NewMessageModal.tsx:253`                                | No people found                                           | same as ConversationList                                                 |
| `apps/wallet/src/components/SendTransactionModal/SelectWalletSheet.tsx:103`                    | No wallet address found for this user.                    | `py-8 text-sm font-bold text-ui-v2-text-secondary`                       |
| `apps/wallet/src/routes/perps.history.tsx:219`                                                 | No history yet                                            | `py-12 text-center text-sm text-second`                                  |

### 2.7 Out of scope

Not empty states, leave them alone: `NotFound` pages (`not-found.tsx`, `GhostError`), `NotLoginFallback` / `FireflyLoginFallback` / `SuspendedAccountFallback`, end-of-list footers ("No more positions", "No more data available."), loading text, toasts, button labels ("No Route Found", "No voting power"), the DM "Start Conversation" page, and the chat composer disclaimer.

## 3. Spec

### 3.1 Sizes

Three sizes, chosen by the container, not by the screen:

| size | Use for                                                                                                                                                                                           | Illustration                   | Padding (y)    | Message                   | Description         | Illustration → message | Message → description | Text → action |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------------- | ------------------------- | ------------------- | ---------------------- | --------------------- | ------------- |
| `lg` | A list that is the main content of a page or tab: feeds, profile tabs, followers, notifications, bookmarks, search results, chat Artifacts page                                                   | 160×128                        | 80px (`py-20`) | 15px (`text-medium`) bold | 14px (`text-sm`)    | 16px                   | 4px                   | 24px          |
| `md` | A list inside a modal, drawer, side panel, picker or fixed-height box: wallet token/network pickers, wallet tabs, chat history drawer, compose drafts, red packet history, prediction open orders | 120×96                         | 48px (`py-12`) | 14px (`text-sm`) bold     | 13px (`text-small`) | 12px                   | 4px                   | 16px          |
| `sm` | A small widget or a section inside a card: charts, order books, perps panels, holders, search suggestions, settings sub-lists, calendar                                                           | none by default (opt-in 80×64) | 24px (`py-6`)  | 14px (`text-sm`) regular  | 13px (`text-small`) | 8px                    | 4px                   | 12px          |

- Text is always centered, with `max-w-xs` (320px) on the description so long hints wrap.
- `fill` (boolean) makes the block `flex-1` and vertically centered in its parent instead of using top padding. It replaces `position="absolute"`, `grow justify-center`, `h-[478px] justify-center` and `h-[274px]`. The fixed height stays on the parent.
- Callers do not pass vertical margin or padding through `className`. The `mt-20` / `md:pt-[228px]` / `mt-8` overrides go away; any extra offset a page needs is a page-layout decision on the wrapper, not the empty state.

### 3.2 Colors

| Part         | Token         | Notes                                                                                                |
| ------------ | ------------- | ---------------------------------------------------------------------------------------------------- |
| Illustration | `text-third`  | Unchanged; all illustrations use `currentColor`.                                                     |
| Message      | `text-second` | Bold at `lg` and `md`, regular at `sm`. Never `text-main`: the message is a subtext, not foreground. |
| Description  | `text-second` | Regular, one step smaller than the message.                                                          |

`text-secondary` (the blue-gray `#767f8d`) and `text-main` are not used in empty states, and callers do not recolor them (the wallet ui-v2 overrides were removed).

### 3.3 Illustration vs. icon

- `illustration`: one of the `@dimensiondev/assets` empty pictures (ghost default, `bet-history-empty`, `swap-empty`, `chat-history-empty`, `telegram-chats-empty`, wallet `no-data`). Passed without `width`/`height`; the component sizes it from `size`.
- `icon`: a glyph from `@dimensiondev/icons` for feature-specific empties (archive, share, mail, search). Rendered 24px inside a 48px `bg-lightBg` circle (the DM pattern), same position as the illustration. Replaces the bare 40px/24px glyphs.
- `illustration={false}` (and `icon` absent) renders text only. `null` behaves like `false`.

### 3.4 Content

- `message`: plain text saying what is missing. No wrapper elements, no margins.
- `description`: optional hint for the next step.
- `action`: at most one `ActionButton`, `size="sm"` for `md`/`sm`, default size for `lg`.
- Search pages pass `SearchNoResultsMessage` as `message` and `SearchNoResultsDescription` (or their own hint) as `description`.

## 4. Component API

`NoResultsFallback` was evolved in place (103 files already imported it; the guideline forbids per-feature empty-state components).

```tsx
interface NoResultsFallbackProps {
    message: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    size?: 'sm' | 'md' | 'lg'; // default 'lg'
    illustration?:
        | ComponentType<SVGAttributes<SVGElement>>
        | false; // default ghost (lg/md), none (sm)
    icon?: ReactNode; // glyph in a 48px round badge
    fill?: boolean; // grow + center in the parent instead of top padding
    className?: string; // horizontal layout, background, fixed height with `fill`
}
```

Removed: `messageClassName`, `position`. The old `icon` (an illustration element) is now `illustration` (a component); `icon` is the glyph badge. Wallet `TabEmptyState` follows `md` (its uppercase caption is gone).

The chat Bookmarks tab got its own illustration (`packages/assets/chat-bookmarks-empty.svg`) instead of the `BookmarkIcon` glyph.

## 5. Left as is

- `apps/web/src/components/Posts/TweetSpace.tsx` "This space does not exist.": a not-found state inside a space card, same family as `NotFound`.
- The out-of-scope list in §2.7.
