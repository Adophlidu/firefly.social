export const LENS_PRO_GROUP_ID = '0x4BE5b4519814A57E6f9AaFC6afBB37eAEeE35aA3';
// Seed for the suggested-follows fallback. Since 2026-11 the Lens API rejects unbounded
// ACCOUNT_SCORE ordering on `accounts` (it caused Aurora outages upstream), so the global
// top-accounts list is gone; the score-ordered followers of the official `lens` account
// (bounded by that follow graph, hence still legal to order) stand in for it.
export const LENS_SUGGESTED_FOLLOWS_SEED = '0x97eA27f43F221CF1685Dd10e298d29B56e811169';
export const FAKE_REFRESH_TOKEN = 'FAKE_LENS_REFRESH_TOKEN';
// The global `lens/` username namespace. Usernames in any other namespace are app-specific
// (e.g. `smol_universe_test/foo`) and can share a local name with a different global account.
export const LENS_GLOBAL_NAMESPACE = '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615';
