import type { ProfileSource } from '@dimensiondev/enums';
import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type {
    BoundFireflyAccount,
    BoundFireflyLookupParam,
} from '#/providers/firefly/endpoint/getBoundFireflyAccount.js';

export type BindConflictSource = ProfileSource | 'Wallet';

export interface BindConflictModalOpenProps {
    source: BindConflictSource;
    /** Optional label for the conflicting account (e.g. `@handle`, `0x1234…5678`). */
    accountLabel?: string;
    /** External identity lookup to resolve the bound Firefly account via `/v1/user/simpleProfiles`. */
    lookup?: BoundFireflyLookupParam;
    /** Pre-fetched bound Firefly account when already resolved (e.g. from Bluesky handle pre-check). */
    boundAccount?: BoundFireflyAccount | null;
    /**
     * Explicit switch action. Provided only when a verified session is already available
     * so switching always requires a deliberate click and never happens automatically.
     */
    onSwitchAccount?: () => Promise<void>;
}

export type BindConflictModalCloseProps = 'keep_current' | 'switch_account';

export type BindConflictModalRefType = SingletonModalRefCreator<
    BindConflictModalOpenProps,
    BindConflictModalCloseProps
>;

export const BindConflictModalRef = new SingletonModal<BindConflictModalOpenProps, BindConflictModalCloseProps>();
