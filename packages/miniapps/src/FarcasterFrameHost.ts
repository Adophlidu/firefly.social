import { assert } from '@dimensiondev/utils/assert';
import { NotImplementedError } from '@dimensiondev/utils/error';
import type { Context, MiniAppHost, SignInOptions } from '@farcaster/miniapp-host';

import type { FrameV2 } from '#/types.js';

type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;

/** Mini apps may only open http(s) links; any other scheme (javascript:, intent:, ...) is dropped. */
function isHttpUrl(url: string): boolean {
    if (typeof url !== 'string' || !URL.canParse(url)) return false;
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:';
}

/** A CAIP-2 chain reference is accepted only as a positive decimal integer. */
function parseChainId(reference: string): number | null {
    if (!/^[1-9]\d*$/.test(reference)) return null;
    const chainId = Number(reference);
    return Number.isSafeInteger(chainId) ? chainId : null;
}

type SignInResult = UnwrapPromise<ReturnType<MiniAppHost['signIn']>>;

/** Parsed CAIP-19 asset id, the subset `viewToken` needs. */
export interface ParsedToken {
    namespace: string;
    chainReference: string;
    reference: string;
}

/**
 * Behaviour the embedding app injects. Every entry is optional — a missing one
 * makes the matching SDK action a no-op (and drops it from `getCapabilities`).
 */
export interface FarcasterFrameHostOptions<TProfile = unknown> {
    debug?: boolean;
    frame?: () => FrameV2;
    ready?: MiniAppHost['ready'];
    signIn?: (options: SignInOptions) => Promise<SignInResult | null>;
    close?: MiniAppHost['close'];
    setPrimaryButton?: MiniAppHost['setPrimaryButton'];
    composeCast?: MiniAppHost['composeCast'];
    viewCast?: (hash: string) => void;
    viewProfile?: (profile: TProfile) => void;
    openMiniApps?: (frame: FrameV2) => void;
    eip6963RequestProvider?: () => void;
    swapToken?: MiniAppHost['swapToken'];
}

/**
 * Firefly-specific wiring the host needs but does not own: routing, wallet,
 * telemetry, profile lookups, i18n copy. Bound once per app in
 * `createFarcasterFrameHost`.
 */
export interface FarcasterFrameHostDeps<TProfile = unknown> {
    siteUrl: string;
    /** Chain ids advertised through `getChains()` as `eip155:<id>`. */
    chainIds: readonly number[];
    logger?: Pick<Console, 'debug'>;
    openWindow: (url: string) => void;
    enqueueWarning: (message: string) => void;
    /** Read at call time so the i18n catalog is already loaded. */
    messages: {
        readonly failedToOpenMiniApp: string;
        readonly noProfileFound: string;
    };
    loadFrame: (url: string) => Promise<FrameV2 | null>;
    hasCustodyWallet: (fid: string) => Promise<boolean>;
    signInWithCustody: (frame: FrameV2, fid: string, options: SignInOptions) => Promise<SignInResult>;
    captureSignInEvent: (type: 'mnemonic', frame: FrameV2) => void;
    resolveProfile: (fid: string) => Promise<TProfile | null>;
    resolveProfileUrl: (profile: TProfile) => string;
    parseToken: (token: string) => ParsedToken;
    resolveAddressExplorerUrl: (chainId: number, address: string) => string | undefined;
}

/**
 * A Farcaster `MiniAppHost` whose app-specific behaviour is injected: `options`
 * carries per-embed callbacks (viewer modal vs. standalone client), `deps`
 * carries the app's routing / wallet / telemetry wiring.
 */
export class FarcasterFrameHost<TProfile = unknown> implements MiniAppHost {
    constructor(
        public context: Context.MiniAppContext,
        public options: FarcasterFrameHostOptions<TProfile> | undefined,
        public deps: FarcasterFrameHostDeps<TProfile>,
    ) {}

    private debug(...args: unknown[]) {
        this.deps.logger?.debug(...args);
    }

    addFrame: MiniAppHost['addFrame'] = () => {
        this.debug('[frame host]: addFrame');
        return Promise.resolve({});
    };

    addMiniApp: MiniAppHost['addMiniApp'] = () => {
        this.debug('[frame host]: addMiniApp');
        throw new NotImplementedError();
    };

    openMiniApp: MiniAppHost['openMiniApp'] = async (options) => {
        this.debug('[frame host]: openMiniApp', options);
        const frame = await this.deps.loadFrame(options.url);
        if (!frame) {
            this.deps.enqueueWarning(this.deps.messages.failedToOpenMiniApp);
            return;
        }

        this.options?.openMiniApps?.(frame);
    };

    close: MiniAppHost['close'] = () => {
        this.debug('[frame host]: close');
        this.options?.close?.();
    };

    openUrl: MiniAppHost['openUrl'] = (url) => {
        this.debug('[frame host]: openUrl', url);
        if (!isHttpUrl(url)) {
            this.debug('[frame host]: openUrl rejected, only http(s) URLs may be opened', url);
            return;
        }
        this.deps.openWindow(url);
    };

    ready: MiniAppHost['ready'] = (options) => {
        this.debug('[frame host]: ready');
        this.options?.ready?.(options);
    };

    setPrimaryButton: MiniAppHost['setPrimaryButton'] = (options) => {
        this.debug('[frame host]: setPrimaryButton', options);
        this.options?.setPrimaryButton?.(options);
    };

    signIn: MiniAppHost['signIn'] = async (options) => {
        const frame = this.options?.frame?.();
        if (!frame) throw new Error('Frame is not available');

        const fid = `${this.context.client.clientFid}`;

        // sign in with custody wallet
        const checked = await this.deps.hasCustodyWallet(fid);
        if (checked) {
            const signed = await this.deps.signInWithCustody(frame, fid, options);

            this.deps.captureSignInEvent('mnemonic', frame);

            return signed;
        }

        const signed = await this.options?.signIn?.(options);
        if (!signed) throw new Error('Failed to sign in farcaster');

        return signed;
    };

    signManifest: MiniAppHost['signManifest'] = async () => {
        throw new NotImplementedError();
    };

    viewToken: MiniAppHost['viewToken'] = async (options) => {
        const token = this.deps.parseToken(options.token);

        const chainId = parseChainId(token.chainReference);
        if (chainId === null) throw new Error(`Invalid chain id = ${token.chainReference}`);

        switch (token.namespace) {
            case 'erc20':
                this.deps.openWindow(
                    `${this.deps.siteUrl}/token/${encodeURIComponent(token.reference)}?chainId=${chainId}`,
                );
                break;
            case 'erc721': {
                // The dedicated NFT page has been retired; open the contract on a block explorer instead.
                const link = this.deps.resolveAddressExplorerUrl(chainId, token.reference);
                if (link) this.deps.openWindow(link);
                break;
            }
            default:
                throw new Error(`Unsupported token type of namespace = ${token.namespace}`);
        }
    };

    sendToken: MiniAppHost['sendToken'] = async (options) => {
        this.debug('[frame host]: sendToken', options);
        throw new NotImplementedError();
    };

    swapToken: MiniAppHost['swapToken'] = async (options) => {
        assert(this.options?.swapToken, 'swapToken is not available');
        return this.options.swapToken(options);
    };

    viewCast: MiniAppHost['viewCast'] = async (options) => {
        this.debug('[frame host]: viewCast', options);

        const path = `/post/farcaster/${options.hash}`;

        if (this.options?.viewCast) {
            this.options.viewCast(options.hash);
        } else {
            this.deps.openWindow(`${this.deps.siteUrl}${path}`);
        }
    };

    composeCast: MiniAppHost['composeCast'] = async (options) => {
        this.debug('[frame host]: composeCast', options);
        assert(this.options?.composeCast, 'composeCast is not available');
        return this.options?.composeCast?.(options);
    };

    viewProfile: MiniAppHost['viewProfile'] = async (options) => {
        this.debug('[frame host]: viewProfile', options);

        const profile = await this.deps.resolveProfile(`${options.fid}`);
        if (!profile) {
            this.deps.enqueueWarning(this.deps.messages.noProfileFound);
            return;
        }

        if (this.options?.viewProfile) {
            this.options?.viewProfile?.(profile);
        } else {
            this.deps.openWindow(this.deps.resolveProfileUrl(profile));
        }
    };

    ethProviderRequest: MiniAppHost['ethProviderRequest'] = (payload) => {
        this.debug('[frame host]: ethProviderRequest', payload);
        throw new NotImplementedError();
    };

    ethProviderRequestV2: MiniAppHost['ethProviderRequestV2'] = (payload) => {
        this.debug('[frame host]: ethProviderRequestV2', payload);
        throw new NotImplementedError();
    };

    eip6963RequestProvider: MiniAppHost['eip6963RequestProvider'] = () => {
        this.options?.eip6963RequestProvider?.();
    };

    impactOccurred: MiniAppHost['impactOccurred'] = () => {
        this.debug('[frame host]: impactOccurred');
        return Promise.resolve();
    };

    notificationOccurred: MiniAppHost['notificationOccurred'] = () => {
        this.debug('[frame host]: notificationOccurred');
        return Promise.resolve();
    };

    selectionChanged: MiniAppHost['selectionChanged'] = () => {
        this.debug('[frame host]: selectionChanged');
        return Promise.resolve();
    };

    getCapabilities: MiniAppHost['getCapabilities'] = () => {
        this.debug('[frame host]: getCapabilities');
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
            'actions.swapToken',
            'actions.openMiniApp',
            // 'haptics.impactOccurred',
            // 'haptics.notificationOccurred',
            // 'haptics.selectionChanged',
            // 'back',
        ]);
    };

    getChains: MiniAppHost['getChains'] = async () => {
        this.debug('[frame host]: getChains');
        return this.deps.chainIds.map((chainId) => `eip155:${chainId}`);
    };

    updateBackState: MiniAppHost['updateBackState'] = () => {
        this.debug('[frame host]: updateBackState');
        return Promise.resolve();
    };

    requestCameraAndMicrophoneAccess: MiniAppHost['requestCameraAndMicrophoneAccess'] = () => {
        this.debug('[frame host]: requestCameraAndMicrophoneAccess');
        return Promise.resolve();
    };
}
