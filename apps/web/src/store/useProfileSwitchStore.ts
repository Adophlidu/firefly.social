import type { ProfilePageSource, Source } from '@dimensiondev/enums';
import type { FireflyAccountProfile, FireflyIdentity, FireflyProfile } from '@dimensiondev/types/firefly';
import { create } from 'zustand';

/** A pending switch older than this is stale (the navigation failed or was abandoned). */
const PENDING_SWITCH_TTL_MS = 15_000;

export interface PendingProfileSwitch {
    source: ProfilePageSource | Source.Firefly;
    identity: FireflyIdentity;
    /** The related accounts of the profile being left; they are the same for every platform tab. */
    profiles: FireflyProfile[];
    fireflyAccount: FireflyAccountProfile | null;
    startedAt: number;
}

interface ProfileSwitchState {
    pending: PendingProfileSwitch | null;
    start: (pending: Omit<PendingProfileSwitch, 'startedAt'>) => void;
    clear: () => void;
}

/** The platform tab the user just clicked, so the loading fallback can keep the profile header in place. */
export const useProfileSwitchStore = create<ProfileSwitchState>((set) => ({
    pending: null,
    start: (pending) => set({ pending: { ...pending, startedAt: Date.now() } }),
    clear: () => set((state) => (state.pending ? { pending: null } : state)),
}));

export function isFreshProfileSwitch(pending: PendingProfileSwitch | null, now = Date.now()) {
    return !!pending && now - pending.startedAt < PENDING_SWITCH_TTL_MS;
}
