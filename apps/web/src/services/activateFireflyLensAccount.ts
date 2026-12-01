import { ensureCreatedFireflyWallet } from '#/helpers/ensureCreatedFireflyWallet.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { createLensAccount } from '#/providers/firefly/lens-account/createLensAccount.js';
import { buildFireflyLensSessionFromResponse } from '#/providers/firefly-lens/buildFireflyLensSessionFromResponse.js';
import { populateFireflyLensAccount } from '#/providers/firefly-lens/populateFireflyLensAccount.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ensureFireflyLensSessionInStore } from '#/services/ensureFireflyLensSessionInStore.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * The name and avatar for the new Lens account. A session restored from storage leaves the store
 * with a placeholder profile (empty name and avatar), so fall back to the account connections.
 */
async function resolveLensAccountMetadata(profile: Pick<Profile, 'displayName' | 'pfp'>) {
    if (profile.displayName) return { name: profile.displayName, avatar: profile.pfp || undefined };

    const account = (await getAllConnections()).account.find((x) => !!x.uid);
    const name = account?.displayName || (account?.uid ? `Firefly ${account.uid}` : '');
    if (!name) throw new Error('Failed to resolve the Firefly profile name');
    return { name, avatar: account?.avatar || profile.pfp || undefined };
}

/**
 * Create the Firefly Lens account for a signed-in user who has none (only new
 * signups get one automatically, see `autoCreateLensAccount`) and put it in the
 * store. The backend errors when an account is already bound, so any outcome
 * without a session falls back to recovering the existing one.
 */
export async function activateFireflyLensAccount() {
    const fireflyProfile = useFireflyProfileStore.getState().currentProfile;
    if (!fireflyProfile) throw new Error('Not signed in to Firefly');
    const { profileId } = fireflyProfile;
    const isCurrent = () => useFireflyProfileStore.getState().currentProfile?.profileId === profileId;

    let createError: unknown = null;
    try {
        // The backend deploys the Lens account from the user's Privy EVM wallet (FW-8052).
        const address = (await ensureCreatedFireflyWallet('eth'))?.address;
        if (!address) throw new Error('Failed to ensure Firefly wallet');
        if (!isCurrent()) return;

        const metadata = await resolveLensAccountMetadata(fireflyProfile);
        if (!isCurrent()) return;

        const response = await createLensAccount(metadata);
        if (!isCurrent()) return;

        const session = buildFireflyLensSessionFromResponse(response);
        if (session) {
            await populateFireflyLensAccount(session);
            return;
        }
    } catch (error) {
        createError = error;
    }

    if (!isCurrent()) return;
    await ensureFireflyLensSessionInStore(useFireflyLensProfileStore.getState(), isCurrent);
    if (useFireflyLensProfileStore.getState().currentProfile) return;
    throw createError ?? new Error('Failed to activate the Firefly Lens account');
}
