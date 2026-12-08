# Web3 Hotpot Giveaway (Haidilao Singapore × Firefly, TOKEN2049, FW-8193)

Moved from `apps/hotpot` after it ended. `firefly.social/firefly-hotpot` embeds the landing page. The staff page `firefly.social/haidilaoredeem`, which voucher QR codes point to, has been removed.

Worth knowing before copying from it:

- **Hosts** (`lib/login.ts`): iframe bridge when embedded, else the native bridge in the Firefly app, else a plain web fallback.
- **X session check**: the web host answers `IS_TWITTER_LOGGED_IN` only after it has verified the saved session. A host that does not answer never blocks the user.
- **Share**: neither host can quote or repost, so the post's last line is the giveaway link. The web host reports the published X post id; the app reports nothing, so the quest counts once the composer opens.
- **Mentions** (`lib/mentions.ts`): put a space after each mention, because Android only recognizes `@handle `. The accounts come from `packages/constants/src/mentions.ts`.
- **Follow**: the app needs the numeric X id (`profileId`). Pass Firefly links to the app's `openUrl`, not x.com ones, which iOS drops silently.
- **Token**: the app can answer the first read late, so `HotpotDataContext` polls while signed out.
- **Languages**: six instead of the usual three, with an on-page switcher (`locale.ts`, `LanguageSwitcher`).
- **Backend**: `/v1/t2049-hotpot*` and `/v1/task`.
