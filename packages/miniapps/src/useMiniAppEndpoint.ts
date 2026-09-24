import { IS_DEVELOPMENT } from '@dimensiondev/constants';
import { exposeToEndpoint, type HostEndpoint } from '@farcaster/miniapp-host';
import { type RefObject, useEffect, useRef } from 'react';

import { createMiniAppIframeEndpoint, resolveMiniAppOrigin } from '#/createMiniAppIframeEndpoint.js';

type ExposeOptions = Parameters<typeof exposeToEndpoint>[0];

/** The host side of the mini app <-> iframe channel. */
export type MiniAppEndpoint = HostEndpoint;

export interface UseMiniAppEndpointOptions {
    /** The iframe hosting the mini app; the effect no-ops until it is mounted. */
    iframeRef: RefObject<HTMLIFrameElement | null>;
    /** Filled with the live endpoint while exposed, reset to null on teardown. */
    endpointRef: RefObject<MiniAppEndpoint | null>;
    /**
     * The URL the iframe loads. Its origin is the only one the host accepts
     * messages from and replies to; the effect no-ops while it is not http(s).
     */
    miniAppUrl: string | null | undefined;
    /** The Farcaster mini app host to expose; the effect no-ops while it is nullish. */
    sdk: ExposeOptions['sdk'] | null | undefined;
    /** EIP-1193 provider bridged to the iframe. Memoize it — a new identity re-exposes. */
    ethProvider?: ExposeOptions['ethProvider'];
    /** Extra gate; while false the effect no-ops (e.g. the native bridge is not ready). */
    enabled?: boolean;
    /**
     * Runs once the endpoint is live; its return value runs on teardown (e.g. arming a
     * load timeout). Read through a ref, so it need not be stable.
     */
    onExpose?: (endpoint: MiniAppEndpoint) => (() => void) | void;
}

/**
 * Wires a Farcaster mini app host to an iframe through an endpoint bound to that
 * iframe and the mini app origin, and tears it down with the effect. Shared by
 * the standalone `/frame` client and the frame viewer modal, which differ only
 * in how they build the host and what they arm alongside it.
 */
export function useMiniAppEndpoint({
    iframeRef,
    endpointRef,
    miniAppUrl,
    sdk,
    ethProvider,
    enabled = true,
    onExpose,
}: UseMiniAppEndpointOptions): void {
    const onExposeRef = useRef(onExpose);
    onExposeRef.current = onExpose;

    const miniAppOrigin = resolveMiniAppOrigin(miniAppUrl);

    useEffect(() => {
        if (!enabled) return;
        const iframe = iframeRef.current;
        if (!iframe || !sdk || !miniAppOrigin) return;

        const endpoint = createMiniAppIframeEndpoint({
            iframe,
            origin: miniAppOrigin,
            debug: IS_DEVELOPMENT,
        });
        const cleanup = exposeToEndpoint({
            debug: IS_DEVELOPMENT,
            endpoint,
            sdk,
            ethProvider,
            miniAppOrigin,
        });
        endpointRef.current = endpoint;
        const teardown = onExposeRef.current?.(endpoint);

        return () => {
            teardown?.();
            cleanup();
            endpointRef.current = null;
        };
        // iframeRef/endpointRef are stable refs; re-expose when the host, provider, origin or gate changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, sdk, ethProvider, miniAppOrigin]);
}
