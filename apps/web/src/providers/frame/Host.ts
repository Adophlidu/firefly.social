import { Source } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { assert } from '@dimensiondev/utils/assert';
import { NotImplementedError } from '@dimensiondev/utils/error';
import { ETHEREUM_CHAIN_IDS } from '@dimensiondev/web3/chains';
import { parseCAIP19 } from '@dimensiondev/web3/utils';
import type { Context, MiniAppHost, SignInOptions } from '@farcaster/miniapp-host';
import { t } from '@lingui/core/macro';
import { first } from 'lodash-es';
import type { UnwrapPromise } from 'next/dist/lib/coalesced-function.js';
import urlcat from 'urlcat';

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

export class FarcasterFrameHost implements MiniAppHost {
    constructor(
        public context: Context.MiniAppContext,
        public options?: {
            debug?: boolean;
            frame?: () => FrameV2;
            ready?: MiniAppHost['ready'];
            signIn?: (options: SignInOptions) => Promise<UnwrapPromise<ReturnType<MiniAppHost['signIn']>> | null>;
            close?: MiniAppHost['close'];
            setPrimaryButton?: MiniAppHost['setPrimaryButton'];
            composeCast?: MiniAppHost['composeCast'];
            viewCast?: (hash: string) => void;
            viewProfile?: (profile: Profile) => void;
            openMiniApps?: (frame: FrameV2) => void;
            eip6963RequestProvider?: () => void;
            swapToken?: MiniAppHost['swapToken'];
        },
    ) {}

    addFrame: MiniAppHost['addFrame'] = () => {
        logger.debug('[frame host]: addFrame');
        return Promise.resolve({});
    };

    addMiniApp: MiniAppHost['addMiniApp'] = () => {
        logger.debug('[frame host]: addMiniApp');
        throw new NotImplementedError();
    };

    openMiniApp: MiniAppHost['openMiniApp'] = async (options) => {
        logger.debug('[frame host]: openMiniApp', options);
        const frames = await FrameLoader.load([options.url]);
        const frame = first(frames)?.value;
        if (!frame) {
            enqueueWarningMessage(t`Failed to open miniapp`);
            return;
        }

        this.options?.openMiniApps?.(frame as FrameV2);
    };

    close: MiniAppHost['close'] = () => {
        logger.debug('[frame host]: close');
        this.options?.close?.();
    };

    openUrl: MiniAppHost['openUrl'] = (url) => {
        logger.debug('[frame host]: openUrl', url);
        openWindow(url);
    };

    ready: MiniAppHost['ready'] = (options) => {
        logger.debug('[frame host]: ready');
        this.options?.ready?.(options);
    };

    setPrimaryButton: MiniAppHost['setPrimaryButton'] = (options) => {
        logger.debug('[frame host]: setPrimaryButton', options);
        this.options?.setPrimaryButton?.(options);
    };

    signIn: MiniAppHost['signIn'] = async (options) => {
        const frame = this.options?.frame?.();
        if (!frame) throw new Error('Frame is not available');

        const fid = `${this.context.client.clientFid}`;

        // sign in with custody wallet
        const checked = await checkCustodyWallet(fid);
        if (checked) {
            const signed = await signInWithFarcaster(frame, fid, options);

            captureFrameSignInEvent('mnemonic', frame);

            return signed;
        }

        const signed = await this.options?.signIn?.(options);
        if (!signed) throw new Error('Failed to sign in farcaster');

        return signed;
    };

    signManifest: MiniAppHost['signManifest'] = async (options) => {
        throw new NotImplementedError();
    };

    viewToken: MiniAppHost['viewToken'] = async (options) => {
        const token = parseCAIP19(options.token);

        const chainId = token.chainReference;
        switch (token.namespace) {
            case 'erc20':
                openWindow(`${SITE_URL}/token/${token.reference}?chainId=${chainId}`);
                break;
            case 'erc721': {
                // The dedicated NFT page has been retired; open the contract on a block explorer instead.
                const link = BlockScanExplorerResolver.addressLink(Number(chainId), token.reference);
                if (link) openWindow(link);
                break;
            }
            default:
                throw new Error(`Unsupported token type of namespace = ${token.namespace}`);
        }
    };

    sendToken: MiniAppHost['sendToken'] = async (options) => {
        logger.debug('[frame host]: sendToken', options);
        throw new NotImplementedError();
    };

    swapToken: MiniAppHost['swapToken'] = async (options) => {
        assert(this.options?.swapToken, 'swapToken is not available');
        return this.options.swapToken(options);
    };

    viewCast: MiniAppHost['viewCast'] = async (options) => {
        logger.debug('[frame host]: viewCast', options);

        const u = `/post/farcaster/${options.hash}`;

        if (this.options?.viewCast) {
            this.options.viewCast(options.hash);
        } else {
            openWindow(urlcat(SITE_URL, u));
        }
    };

    // @ts-ignore
    composeCast: MiniAppHost['composeCast'] = async (options) => {
        logger.debug('[frame host]: composeCast', options);
        assert(this.options?.composeCast, 'composeCast is not available');
        return this.options?.composeCast?.(options);
    };

    viewProfile: MiniAppHost['viewProfile'] = async (options) => {
        logger.debug('[frame host]: viewProfile', options);

        const profile = await getProfileById(Source.Farcaster, `${options.fid}`);
        if (!profile) {
            enqueueWarningMessage(t`No profile found`);
            return;
        }

        if (this.options?.viewProfile) {
            this.options?.viewProfile?.(profile);
        } else {
            openWindow(getProfileUrl(profile));
        }
    };

    ethProviderRequest: MiniAppHost['ethProviderRequest'] = (payload) => {
        logger.debug('[frame host]: ethProviderRequest', payload);
        throw new NotImplementedError();
    };

    ethProviderRequestV2: MiniAppHost['ethProviderRequestV2'] = (payload) => {
        logger.debug('[frame host]: ethProviderRequestV2', payload);
        throw new NotImplementedError();
    };

    eip6963RequestProvider: MiniAppHost['eip6963RequestProvider'] = () => {
        this.options?.eip6963RequestProvider?.();
    };

    impactOccurred: MiniAppHost['impactOccurred'] = () => {
        logger.debug('[frame host]: impactOccurred');
        return Promise.resolve();
    };

    notificationOccurred: MiniAppHost['notificationOccurred'] = () => {
        logger.debug('[frame host]: notificationOccurred');
        return Promise.resolve();
    };

    selectionChanged: MiniAppHost['selectionChanged'] = () => {
        logger.debug('[frame host]: selectionChanged');
        return Promise.resolve();
    };

    getCapabilities: MiniAppHost['getCapabilities'] = () => {
        logger.debug('[frame host]: getCapabilities');
        return Promise.resolve([
            'wallet.getEthereumProvider',
            'wallet.getSolanaProvider',
            'actions.ready',
            'actions.openUrl',
            'actions.close',
            'actions.setPrimaryButton',
            // 'actions.addMiniApp',
            'actions.signIn',
            'actions.viewCast',
            'actions.viewProfile',
            'actions.composeCast',
            'actions.viewToken',
            // 'actions.sendToken',
            // 'actions.swapToken',
            'actions.openMiniApp',
            // 'haptics.impactOccurred',
            // 'haptics.notificationOccurred',
            // 'haptics.selectionChanged',
            // 'back',
        ]);
    };

    getChains: MiniAppHost['getChains'] = async () => {
        logger.debug('[frame host]: getChains');
        return ETHEREUM_CHAIN_IDS.map((chainId) => `eip155:${chainId}`);
    };

    updateBackState: MiniAppHost['updateBackState'] = () => {
        logger.debug('[frame host]: updateBackState');
        return Promise.resolve();
    };

    requestCameraAndMicrophoneAccess: MiniAppHost['requestCameraAndMicrophoneAccess'] = () => {
        logger.debug('[frame host]: requestCameraAndMicrophoneAccess');
        return Promise.resolve();
    };
}
