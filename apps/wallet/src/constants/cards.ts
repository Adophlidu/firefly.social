import { envs } from '@dimensiondev/envs/wallet';
import { createCardsQueryKeys } from '@dimensiondev/renaiss/queryKeys';

/** The Renaiss network every `/v1/renaiss/*` request targets; must match apps/web. */
export const RENAISS_NETWORK = envs.external.NEXT_PUBLIC_RENAISS_NETWORK;

/** Same factory as apps/web, so both apps share the key prefixes. */
export const CARDS_QUERY_KEYS = createCardsQueryKeys(RENAISS_NETWORK);

/** createAccount is still running (a concurrent call or a slow first call). */
export const RENAISS_ACCOUNT_IN_PROGRESS_CODE = 2700;
/** 2699: no custodial key stored yet, 2704: createAccount never called. Both mean "no account yet". */
export const RENAISS_NO_ACCOUNT_CODES: ReadonlySet<number> = new Set([2699, 2704]);

/** Deposit and withdraw status polls: every 3 s for up to 5 minutes. */
export const RENAISS_TRANSFER_POLL_INTERVAL = 3_000;
export const RENAISS_TRANSFER_POLL_TIMEOUT = 5 * 60 * 1_000;
