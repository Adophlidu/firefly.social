import { Source } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import {
    FarcasterFrameHost,
    type FarcasterFrameHostDeps,
    type FarcasterFrameHostOptions,
} from '@dimensiondev/miniapps/FarcasterFrameHost';
import { ETHEREUM_CHAIN_IDS } from '@dimensiondev/web3/chains/eth';
import { parseCAIP19 } from '@dimensiondev/web3/utils/parseCAIP19';
import type { Context } from '@farcaster/miniapp-host';
import { t } from '@lingui/core/macro';

import { enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { getProfileById } from '#/helpers/getProfileById.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { openWindow } from '#/helpers/openWindow.js';
import { logger } from '#/libs/Logger.js';
import { BlockScanExplorerResolver } from '#/providers/ethereum/ExplorerResolver.js';
import { checkCustodyWallet } from '#/providers/firefly/farcaster-account/checkCustodyWallet.js';
import { FrameLoader } from '#/providers/frame/Loader.js';
import { captureFrameSignInEvent } from '#/providers/telemetry/captureFrameSignInEvent.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { signInWithFarcaster } from '#/providers/warpcast/signInWithFarcaster.js';
import type { FrameV2 } from '#/types/frame.js';

/** The Firefly-wired mini app host. `@dimensiondev/miniapps` owns the protocol. */
export type FireflyFrameHost = FarcasterFrameHost<Profile>;

const deps: FarcasterFrameHostDeps<Profile> = {
    siteUrl: SITE_URL,
    chainIds: ETHEREUM_CHAIN_IDS,
    logger,
    openWindow,
    enqueueWarning: enqueueWarningMessage,
    messages: {
        // read at call time so the i18n catalog is loaded
        get failedToOpenMiniApp() {
            return t`Failed to open Mini App`;
        },
        get noProfileFound() {
            return t`No profile found`;
        },
    },
    loadFrame: async (url) => {
        const frames = await FrameLoader.load([url]);
        return (frames[0]?.value as FrameV2 | undefined) ?? null;
    },
    hasCustodyWallet: checkCustodyWallet,
    signInWithCustody: signInWithFarcaster,
    captureSignInEvent: captureFrameSignInEvent,
    resolveProfile: (fid) => getProfileById(Source.Farcaster, fid),
    resolveProfileUrl: (profile) => getProfileUrl(profile),
    parseToken: parseCAIP19,
    resolveAddressExplorerUrl: (chainId, address) => BlockScanExplorerResolver.addressLink(chainId, address),
};

export function createFarcasterFrameHost(
    context: Context.MiniAppContext,
    options?: FarcasterFrameHostOptions<Profile>,
): FireflyFrameHost {
    return new FarcasterFrameHost<Profile>(context, options, deps);
}
