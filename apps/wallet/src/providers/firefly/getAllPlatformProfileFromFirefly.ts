import { NetworkType, Source } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { resolveValue } from '@dimensiondev/utils/resolveValue';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { isHex } from 'viem';

import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export async function getAllPlatformProfileFromFirefly(identity: FireflyIdentity, forceHandle = false) {
    const queryKey = resolveValue(() => {
        switch (identity.source) {
            case Source.Lens:
                if (isHex(identity.id) && !forceHandle) return 'lensProfileId';
                return 'lensHandle';
            case Source.Farcaster:
                return forceHandle ? 'farcasterUsername' : 'fid';
            case Source.Twitter:
                return /^\d+$/.test(identity.id) && !forceHandle ? 'twitterId' : 'twitterHandle';
            case Source.Wallet:
            case Source.WalletMix: {
                const addrType = getAddressType(identity.id, false);
                if (!addrType) return 'walletAddress';

                switch (addrType) {
                    case NetworkType.Ethereum:
                        return 'walletAddress';
                    case NetworkType.Solana:
                        return 'solanaAddress';
                    default:
                        safeUnreachable(addrType);
                        return 'walletAddress';
                }
            }
            case Source.Bsky:
                if (identity.id.startsWith('did:plc:')) return 'bskyDid';
                return 'bskyHandle';
            case Source.Firefly:
                return 'uid';
            case Source.Article:
            case Source.Tokens:
            case Source.Polymarket:
            case Source.Prediction:
            case Source.Telegram:
            case Source.Google:
            case Source.Apple:
            case Source.Email:
            case Source.DAOs:
            case Source.Posts:
            case Source.Notifications:
            case Source.Swap:
            case Source.Transactions:
            case Source.Activities:
            case Source.Perps:
            case Source.Takes:
            case Source.FireflyLens:
                // These sources don't have profile lookup support
                return '';
            default:
                safeUnreachable(identity.source);
                return '';
        }
    });

    return getFireflyEndpoint().getWalletProfileInfo({
        [`${queryKey}`]: identity.id,
    });
}
