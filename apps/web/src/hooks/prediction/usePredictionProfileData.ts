import type { PredictionPlatform } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { useMemo } from 'react';

import { extractFallbackInfo } from '#/helpers/extractFallbackInfo.js';
import { useProxyWalletInfo } from '#/hooks/prediction/useProxyWalletInfo.js';

interface Options {
    platform: PredictionPlatform;
    address: string;
    fallbackInfo?: {
        name?: string;
        avatar?: string;
    };
}

export function usePredictionProfileData({ platform, address, fallbackInfo }: Options) {
    const { data: socialProfile, isLoading } = useProxyWalletInfo(platform, address);

    const {
        name: socialName,
        avatar: socialAvatar,
        handle,
        source,
        profileId,
    } = useMemo(() => {
        if (!socialProfile) return { name: undefined, avatar: undefined };

        const info = extractFallbackInfo(socialProfile, [
            Source.Firefly,
            Source.Twitter,
            Source.Lens,
            Source.Farcaster,
            Source.Bsky,
            Source.Wallet,
        ]);

        // Without a Firefly account, the platform name and avatar win over the linked profile's,
        // but source and profileId still identify who the Follow button targets.
        if (!socialProfile.account && fallbackInfo?.name) return { ...info, name: undefined, avatar: undefined };

        return info;
    }, [socialProfile, fallbackInfo?.name]);

    return {
        source,
        profileId,
        isLoading,
        socialProfile,
        handle,
        name: socialName || fallbackInfo?.name,
        avatar: socialAvatar || fallbackInfo?.avatar,
    };
}
