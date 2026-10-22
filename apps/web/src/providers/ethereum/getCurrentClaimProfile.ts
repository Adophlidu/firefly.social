import { SessionType, type SocialSource, Source } from '@dimensiondev/enums';
import { AuthenticationError } from '@dimensiondev/utils/error';

import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { resolveRedPacketPlatformType } from '#/helpers/resolveRedPacketPlatformType.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import type { CheckClaimStrategyStatusOptions } from '#/providers/types/FireflyRedPacket.js';
import { generateSignaturePacket } from '#/services/generateSignaturePacket.js';

export async function getCurrentClaimProfile(source: SocialSource) {
    const platform = resolveRedPacketPlatformType(source);
    const currentProfile = getCurrentProfileFromStorage(source);

    if (!platform || !currentProfile) return;

    const profile = platform
        ? ({
              needLensAndFarcasterHandle: true,
              platform,
              profileId: currentProfile?.profileId,
              handle: currentProfile.handle,
          } as CheckClaimStrategyStatusOptions['profile'])
        : undefined;

    if (source === Source.Lens) {
        const session = getSessionFromStorage(SessionType.Lens);
        if (!session) throw new AuthenticationError('No Lens session found in storage');

        return {
            ...profile,
            lensToken: session.token,
        } as CheckClaimStrategyStatusOptions['profile'];
    }

    if (source === Source.Farcaster && farcasterSessionHolder.session) {
        const { messageHash, messageSignature, signer } = await generateSignaturePacket();

        return {
            ...profile,
            farcasterMessage: messageHash,
            farcasterSignature: messageSignature,
            farcasterSigner: signer,
        } as CheckClaimStrategyStatusOptions['profile'];
    }

    return profile as CheckClaimStrategyStatusOptions['profile'];
}
