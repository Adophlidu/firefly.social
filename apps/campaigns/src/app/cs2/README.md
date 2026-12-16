# PGL CS2 Major Singapore 2026 (FW-8414)

Moved from `apps/cs2-major-2026`. `firefly.social/event/cs2` embeds it. The bracket and leaderboard were first ported from the TI2026 repo (`DimensionDev/the-international-2026`).

- **Backend**: `/v1/cs2-major/{state,join,leaderboard}` (`services/cs2Major/`) drive the phase, countdown, join flag and PnL board. Times and prizes come from these responses, never from constants. State and leaderboard send the token only when signed in. Reward history is the shared `/v1/polymarket/activity/reward` with `activity_name=cs2`.
- **No daily check-in strip**: `user_daily_task` lists calendar days, not match days.
- **Bracket**: `api/bracket/route.ts` → `services/bracket/`. It needs the server env `PANDASCORE_API_KEY`; without it every match shows TBD and the response has `live: false`. `PANDASCORE_CS2_SERIE_ID` optionally pins the serie.
- **Placing matches**: PandaScore has no round field, so `swiss.ts` replays finished matches and places each one by its teams' W-L record; `playoffs.ts` sorts by match name.
- **Polymarket links** are matched by team pair from gamma `tag_slug=counter-strike-2` (`polymarketSlugs.ts`).
- **Default stage tab** goes by the dates in `constants/cs2Config.ts`.
- **Leaderboard rows** open the predictor's prediction profile: `/profile/firefly/<accountId>/trades/predictions` on the web, `/polymarket/profile/<proxyAddress>` in the app, or the web URL when `proxyAddress` is missing.
