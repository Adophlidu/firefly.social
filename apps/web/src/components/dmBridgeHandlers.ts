import { EMPTY_LIST } from '@dimensiondev/constants';
import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { AttachmentType, type SocialSource, Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import type {
    DmTipIneligible,
    DmTipIneligibleReason,
    DmTipResult,
    IframeBridgeMethod,
    IframeBridgeRequestArguments,
} from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';
import { compact, first, uniqBy } from 'lodash-es';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { openPreviewMediaModal } from '#/controllers/openPreviewMediaModal.js';
import { openAndWaitForCloseTipsModal } from '#/controllers/openTipsModal.js';
import { enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { toFireflyIdentityId } from '#/helpers/isSameProfile.js';
import { resolveFireflyIdentity } from '#/helpers/resolveFireflyProfileId.js';
import { logger } from '#/libs/Logger.js';
import type { TipsSuccessResult } from '#/modals/TipsModal/refs.js';
import { getAllPlatformProfileByIdentity } from '#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js';
import { getAllPlatformProfileFromFirefly } from '#/providers/firefly/endpoint/getAllPlatformProfileFromFirefly.js';
import { refreshActiveLensSession } from '#/providers/orb/chat/client.js';
import type { FireflyIdentity, FireflyProfile } from '#/providers/types/Firefly.js';
import type { Attachment, Profile } from '#/providers/types/SocialMedia.js';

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
