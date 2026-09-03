import { EMPTY_LIST } from '@dimensiondev/constants';
import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { AttachmentType, type SocialSource, Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import type {
    DmProfileRelation,
    DmTipIneligible,
    DmTipIneligibleReason,
    DmTipResult,
    IframeBridgeMethod,
    IframeBridgeRequestArguments,
} from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';
import { compact, first, uniqBy } from 'lodash-es';

import { queryMutedProfile } from '#/batches/queryMutedProfiles.js';
import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { openPreviewMediaModal } from '#/controllers/openPreviewMediaModal.js';
import { openAndWaitForCloseTipsModal } from '#/controllers/openTipsModal.js';
import { enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { toFireflyIdentityId } from '#/helpers/isSameProfile.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveFireflyIdentity } from '#/helpers/resolveFireflyProfileId.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { logger } from '#/libs/Logger.js';
import type { TipsSuccessResult } from '#/modals/TipsModal/refs.js';
import { getAllPlatformProfileByIdentity } from '#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js';
import { getAllPlatformProfileFromFirefly } from '#/providers/firefly/endpoint/getAllPlatformProfileFromFirefly.js';
import { refreshActiveLensSession } from '#/providers/orb/chat/client.js';
import type { FireflyIdentity, FireflyProfile } from '#/providers/types/Firefly.js';
import type { Attachment, Profile, Provider } from '#/providers/types/SocialMedia.js';

/**
 * Host-side implementations of the `/dm-iframe` bridge RPCs. They live next to `IframeBridge.ts`
 * rather than inside it because the bridge module is a client component that drags the whole wallet
 * RPC stack in with it; keeping the DM work here makes it independently importable and testable.
 *
 * Everything here runs outside React, so the React hooks apps/web normally uses for this logic are
 * replaced with their imperative equivalents (zustand `getState()` + `queryClient.fetchQuery` on
 * the very same query keys, so cache is shared with the hooks rather than duplicated).
 */

/** Narrows a `source` string that crossed the bridge back to the host's own enum. */
function resolveBridgeSource(source: string): Source | null {
    const match = Object.values(Source).find((value) => value === source);
    return match ?? null;
}

/** Imperative `useCurrentProfile`, over the store table `getProfileState` already maintains. */
function getCurrentProfile(source: SocialSource): Profile | null {
    return getProfileState(source).currentProfile;
}

/**
 * Imperative `useCurrentFireflyProfilesAll`: the signed-in social profiles plus every profile
 * Firefly has linked to them. The tip guard needs the linked set, not just the signed-in ones —
 * DM identifies its peer by wallet address, which only ever matches a linked wallet profile.
 *
 * A failed link lookup degrades to the signed-in profiles alone, exactly as the hook does when its
 * query rejects.
 */
async function getCurrentFireflyProfilesAll(): Promise<FireflyProfile[]> {
    const currentProfiles = compact(
        SORTED_SOCIAL_SOURCES.map((source) => {
            const profile = getCurrentProfile(source);
            const identity = resolveFireflyIdentity(profile);
            if (!profile || !identity) return undefined;

            return {
                identity,
                handle: profile.handle,
                displayName: profile.handle,
                __origin__: null,
            } satisfies FireflyProfile;
        }),
    );

    // Same precedence the hook uses to pick the identity it resolves links for.
    const identity = first(
        compact([
            resolveFireflyIdentity(getCurrentProfile(Source.Twitter)),
            resolveFireflyIdentity(getCurrentProfile(Source.Lens)),
            resolveFireflyIdentity(getCurrentProfile(Source.Farcaster)),
            resolveFireflyIdentity(getCurrentProfile(Source.Bsky)),
        ]),
    );
    if (!identity) return currentProfiles;

    const linkedProfiles = await queryClient
        .fetchQuery({
            queryKey: ['all-profiles', identity.source, identity.id],
            staleTime: STALE_TIMES.MINUTE_5,
            queryFn: () => getAllPlatformProfileByIdentity(identity, false),
        })
        .catch((error: unknown) => {
            logger.error('[dm bridge] failed to load the linked profiles:', error);
            return EMPTY_LIST;
        });

    return uniqBy([...currentProfiles, ...linkedProfiles], (profile) => toFireflyIdentityId(profile.identity));
}

/**
 * Opens the tips modal and resolves with the tip once it succeeds, or null once the user closes it
 * without sending.
 *
 * `closeOnSuccess` makes the modal close *before* it calls `onSuccess`, so the close promise and
 * the success callback race; the success answer is deferred by a microtask on the close side so a
 * sent tip always wins over the dismissal it triggered.
 */
function openTipsModalForDm(props: {
    identity: FireflyIdentity;
    handle: string | null;
    profiles: FireflyProfile[];
}): Promise<DmTipResult | null> {
    return new Promise<DmTipResult | null>((resolve, reject) => {
        let settled = false;

        const settle = (result: DmTipResult | null) => {
            if (settled) return;
            settled = true;
            resolve(result);
        };

        void openAndWaitForCloseTipsModal({
            ...props,
            closeOnSuccess: true,
            onSuccess: ({ amount, hash, token }: TipsSuccessResult) => {
                settle({
                    amount,
                    hash,
                    token: { id: token.id, symbol: token.symbol, chainId: token.chainId },
                });
            },
        }).then(
            () => queueMicrotask(() => settle(null)),
            (error: unknown) => {
                queueMicrotask(() => {
                    if (settled) return;
                    settled = true;
                    reject(error);
                });
            },
        );
    });
}

/**
 * `DM_REFRESH_LENS_SESSION`: renew the Lens session the DM app authenticates with and hand back the
 * fresh token. The renewal itself is the Orb client's own recovery path, reused verbatim.
 */
export async function handleDmRefreshLensSession({
    account,
}: IframeBridgeRequestArguments[IframeBridgeMethod.DM_REFRESH_LENS_SESSION]) {
    return { token: await refreshActiveLensSession(account) };
}

function ineligible(reason: DmTipIneligibleReason): DmTipIneligible {
    return { ineligible: true, reason };
}

/**
 * `DM_REQUEST_TIP`: run apps/web's own tip flow for the DM peer and report the confirmed tip back.
 *
 * Answers an {@link DmTipIneligible} marker when the peer cannot be tipped at all, so the DM app —
 * which can only screen the active account — can say why instead of appearing to do nothing. Plain
 * `null` means the tip did not happen but nothing is wrong: the user closed the modal, or they are
 * not signed in to Firefly and the login modal opened instead. Only a genuine failure — the peer
 * lookup or the modal itself — rejects, and the DM app reports that one.
 */
export async function handleDmRequestTip({
    identity,
    handle,
}: IframeBridgeRequestArguments[IframeBridgeMethod.DM_REQUEST_TIP]): Promise<DmTipResult | DmTipIneligible | null> {
    if (envs.external.NEXT_PUBLIC_TIPS !== STATUS.Enabled) return ineligible('tips-disabled');

    const source = resolveBridgeSource(identity.source);
    if (!source) {
        logger.error('[dm bridge] refused a tip for an unknown source:', identity.source);
        return null;
    }

    const tipIdentity: FireflyIdentity = { source, id: identity.id };

    // Mirrors the guard the DM conversation menu used to run in-app: never offer to tip yourself,
    // whichever of your linked profiles the peer happens to be.
    const profiles = await getCurrentFireflyProfilesAll();
    if (profiles.some((profile) => isSameFireflyIdentity(profile.identity, tipIdentity))) return ineligible('self-tip');

    if (!getProfileState(Source.Firefly).currentProfileSession) {
        openLoginModalWithGuard({});
        return null;
    }

    try {
        const walletProfiles = await queryClient.fetchQuery({
            queryKey: ['firefly-profile', tipIdentity.source, tipIdentity.id],
            staleTime: STALE_TIMES.MINUTE_10,
            queryFn: () => getAllPlatformProfileFromFirefly(tipIdentity, true),
        });
        const relatedProfiles = formatFireflyProfilesFromWalletProfiles(walletProfiles, { ignoreParticle: true });

        if (!relatedProfiles?.some((profile) => profile.identity.source === Source.Wallet)) {
            const displayName = walletProfiles.account?.displayName || (handle ? `@${handle}` : tipIdentity.id);
            // The host names the peer better than the DM app could, so it keeps this message and
            // the marker tells the DM app to stay quiet.
            enqueueWarningMessage(t`Sorry, we are not able to find a wallet for ${displayName}.`);
            return ineligible('no-wallet');
        }

        return await openTipsModalForDm({ identity: tipIdentity, handle, profiles: relatedProfiles });
    } catch (error) {
        // Reported to the caller rather than toasted here: the DM app turns a rejected tip request
        // into its own localized snackbar (through ENQUEUE_MESSAGE), so a toast here would double it.
        logger.error('[dm bridge] the tip request failed:', error);
        throw error;
    }
}

/**
 * Narrows a DM peer identity onto a social source the host can act on. DM only ever names a Lens
 * peer today, but the check keeps a future source — or a garbled message — away from the provider
 * layer instead of throwing deep inside it.
 */
function resolveDmPeerSource(source: string): SocialSource | null {
    const resolved = resolveBridgeSource(source);
    if (resolved && isSocialSource(resolved)) return resolved;

    logger.error('[dm bridge] refused a profile action for an unknown source:', source);
    return null;
}

/**
 * `DM_GET_PROFILE_RELATION`: report how the signed-in account relates to the DM peer's social
 * profile, so the conversation menu can label Follow/Unfollow and Mute/Unmute correctly.
 *
 * Answers `null` whenever the host cannot say — nobody is signed in to that network, or the lookup
 * failed. That is not an error the user needs to see: the DM app simply keeps its default labels,
 * and a toggle they press afterwards still does the right thing.
 */
export async function handleDmGetProfileRelation({
    identity,
}: IframeBridgeRequestArguments[IframeBridgeMethod.DM_GET_PROFILE_RELATION]): Promise<DmProfileRelation | null> {
    const source = resolveDmPeerSource(identity.source);
    if (!source) return null;

    // With no signed-in profile there is no "me" for the peer to be related to.
    if (!getCurrentProfile(source)) return null;

    try {
        const provider: Provider = resolveSocialMediaProvider(source);
        const [following, muted] = await Promise.all([
            // Optional on the interface — a network without it reports "not following" rather than
            // blocking the whole relation, so the mute label still resolves.
            provider.isFollowedByMe?.(identity.id) ?? false,
            // The batched query `useIsProfileMuted` runs, writing the same cache entry, so a mute
            // toggled from DM and one toggled from a profile page agree with each other.
            queryMutedProfile(source, identity.id),
        ]);

        return { following, muted: !!muted };
    } catch (error) {
        logger.error('[dm bridge] failed to resolve the peer relation:', error);
        return null;
    }
}

/**
 * Refuses the action when nobody is signed in to `source`, opening the login modal exactly as the
 * profile UI's own hooks do. `false` tells the caller to answer `null`: nothing happened, and the
 * host has already put the next step in front of the user.
 */
function ensureSignedInFor(source: SocialSource): boolean {
    if (getCurrentProfile(source)) return true;

    openLoginModalWithGuard({ source });
    return false;
}

/** How the host names the peer in its own copy, matching the profile UI's `@handle` form. */
function resolvePeerDisplayName(identity: { id: string }, handle: string | null) {
    return handle ? `@${handle}` : identity.id;
}

/**
 * These providers report a refusal by resolving `false`, not by throwing, and the profile
 * decorators treat that as a failure — `SetQueryDataForMuteProfile` has already rolled the host's
 * cache back by the time we see it. Turning it into a rejection is what keeps the DM app from
 * toasting success over a change that never happened.
 *
 * The message is localized here rather than in the DM app because only a rejection *with* a message
 * survives the bridge, and the host renders in the user's locale anyway.
 */
function ensureProviderApplied(applied: boolean, message: string) {
    if (applied) return;

    logger.error('[dm bridge] the provider refused the profile action:', message);
    throw new Error(message);
}

/**
 * `DM_TOGGLE_FOLLOW`: follow or unfollow the DM peer's social profile through the same provider
 * calls `useToggleFollow` makes, so the provider's decorators keep apps/web's own follow query data
 * in step and a profile page opened afterwards agrees with the DM menu.
 *
 * Not full parity with the hook: it also emits `captureProfileActionEvent`, which this path skips
 * because the bridge carries an identity and a handle rather than the full `Profile` that telemetry
 * wants. A follow made from DM is therefore absent from the profile-action analytics.
 *
 * Toggles away from the state the DM app is showing rather than re-reading the relation, so the
 * action always matches the label the user clicked. Failures reject: the DM app turns them into its
 * own localized snackbar, so a toast here would double it.
 */
export async function handleDmToggleFollow({
    identity,
    handle,
    currentlyFollowing,
}: IframeBridgeRequestArguments[IframeBridgeMethod.DM_TOGGLE_FOLLOW]): Promise<{ following: boolean } | null> {
    const source = resolveDmPeerSource(identity.source);
    if (!source) return null;
    if (!ensureSignedInFor(source)) return null;

    const displayName = resolvePeerDisplayName(identity, handle);
    const sourceName = resolveSourceName(source);
    const provider = resolveSocialMediaProvider(source);

    if (currentlyFollowing) {
        ensureProviderApplied(
            await provider.unfollow(identity.id),
            t`Failed to unfollow ${displayName} on ${sourceName}.`,
        );
    } else {
        ensureProviderApplied(await provider.follow(identity.id), t`Failed to follow ${displayName} on ${sourceName}.`);
    }

    return { following: !currentlyFollowing };
}

/**
 * `DM_TOGGLE_MUTE`: mute or unmute the DM peer's social profile, mirroring `useToggleMutedProfile`
 * — including the confirmation apps/web always shows before a mute (never before an unmute). The
 * host owns that modal, so the DM menu inherits the same guard; a dismissal answers `null`, which
 * the DM app treats as "nothing happened", exactly like the login case.
 *
 * As with the follow handler, the hook's `captureMuteEvent` telemetry is deliberately skipped: the
 * bridge does not carry the full `Profile` it takes.
 */
export async function handleDmToggleMute({
    identity,
    handle,
    currentlyMuted,
}: IframeBridgeRequestArguments[IframeBridgeMethod.DM_TOGGLE_MUTE]): Promise<{ muted: boolean } | null> {
    const source = resolveDmPeerSource(identity.source);
    if (!source) return null;
    if (!ensureSignedInFor(source)) return null;

    const displayName = resolvePeerDisplayName(identity, handle);

    if (!currentlyMuted) {
        const confirmed = await openAndWaitForCloseConfirmModal({
            title: t`Mute ${displayName}`,
            variant: 'normal',
            content: t`All posts from ${displayName} will be hidden from you`,
            contentClass: 'text-main',
        });
        if (!confirmed) return null;
    }

    const provider: Provider = resolveSocialMediaProvider(source);
    // The block fallback is `useToggleMutedProfile`'s, for a network that only implements blocking.
    // Lens — the only source DM sends today — implements mute directly.
    const mute = provider.muteProfile ?? provider.blockProfile;
    const unmute = provider.unmuteProfile ?? provider.unblockProfile;
    if (!mute || !unmute) {
        logger.error('[dm bridge] the source cannot mute profiles:', source);
        return null;
    }

    const sourceName = resolveSourceName(source);
    if (currentlyMuted) {
        ensureProviderApplied(await unmute(identity.id), t`Failed to unmute ${displayName} on ${sourceName}.`);
    } else {
        ensureProviderApplied(await mute(identity.id), t`Failed to mute ${displayName} on ${sourceName}.`);
    }

    return { muted: !currentlyMuted };
}

/** `DM_OPEN_PREVIEW_MEDIA`: open the host's full-screen media preview over the iframe. */
export function handleDmOpenPreviewMedia({
    index,
    source,
    medias,
}: IframeBridgeRequestArguments[IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA]) {
    const previewSource = resolveBridgeSource(source);
    if (!previewSource) {
        logger.error('[dm bridge] refused a media preview for an unknown source:', source);
        return;
    }

    const attachments: Attachment[] = medias.map((media) => ({
        type: media.type === 'Video' ? AttachmentType.Video : AttachmentType.Image,
        uri: media.uri,
        coverUri: media.coverUri,
        width: media.width,
        height: media.height,
    }));

    openPreviewMediaModal({ index, source: previewSource, medias: attachments });
}
