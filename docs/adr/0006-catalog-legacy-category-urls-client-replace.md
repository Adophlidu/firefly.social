# Old apps/ui category URLs stay alive via client-side `router.replace()`, not server redirect or deletion

When apps/ui moved from one page per category (`/buttons`, `/overlays`, ...) to one page per component (`/buttons/action-button`, ...), the old category URLs needed a fate: delete them, server-redirect them, or keep them resolving client-side.

We keep each old category route as a thin client component that calls `router.replace()` to the category's first component on mount, instead of a server-side `redirect()` from `next/navigation` or deleting the route outright. `router.replace()` is a `history.replaceState` call — no network round-trip, no redirect flash — so old bookmarked/shared links (apps/ui is served at `firefly.social/ui` and gets linked from Slack/docs) land on real content instantly.

Worth recording because a future reader will see these near-empty category page files and may assume they're dead code to delete, or "fix" them by swapping in the server-side `redirect()` — that would reintroduce a full navigation/flash on every old link.
