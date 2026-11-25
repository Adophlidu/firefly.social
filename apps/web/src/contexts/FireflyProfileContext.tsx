'use client';

import { createContext, useContext } from 'react';

export interface FireflyProfileContextValue {
    uid: string;
    /** The account's Firefly-hosted wallets; either may be missing. */
    evmAddress: string | null;
    solanaAddress: string | null;
    /** The Lens account Firefly created for this account (ADR 0003), the author of its Takes. */
    lensAccount: string | null;
    /** The viewer is signed in as this Firefly account. */
    isOwner: boolean;
}

export const FireflyProfileContext = createContext<FireflyProfileContextValue>({
    uid: '',
    evmAddress: null,
    solanaAddress: null,
    lensAccount: null,
    isOwner: false,
});

export function useFireflyProfile() {
    return useContext(FireflyProfileContext);
}
