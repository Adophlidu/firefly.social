'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { type IframeHTMLAttributes, memo, useMemo } from 'react';

const ALLOWED_EMBED_HOSTS = new Set([
    'youtube.com',
    'tape.xyz',
    'twitch.tv',
    'player.twitch.tv',
    'kick.com',
    'player.kick.com',
    'open.spotify.com',
    'soundcloud.com',
    'w.soundcloud.com',
    'oohlala.xyz',
    'tiktok.com',
]);

const SINGLE_IFRAME_RE = /^<iframe\s+([^>]+)>\s*<\/iframe>$/i;

function getIframeAttribute(attributes: string, name: string) {
    // Negative lookbehind prevents matching `name` as a suffix of another attribute,
    // e.g. looking up "src" must not match inside "data-src".
    const match = attributes.match(new RegExp(`(?<![\\w-])${name}\\s*=\\s*"([^"]*)"`, 'i'));
    return match?.[1];
}

function normalizeHostname(hostname: string) {
    return hostname.replace(/^www\./, '').toLowerCase();
}

export interface ParsedEmbedPlayerIframe {
    src: string;
    height: number;
    allow?: string;
    allowFullScreen?: boolean;
    referrerPolicy?: string;
    style?: string;
}

export function parseEmbedPlayerIframe(html: string): ParsedEmbedPlayerIframe | null {
    const trimmed = html.trim();
    if (!trimmed) return null;

    const match = trimmed.match(SINGLE_IFRAME_RE);
    if (!match) return null;

    const attributes = match[1];
    const src = getIframeAttribute(attributes, 'src');
    if (!src) return null;

    const parsedSrc = parseUrl(src);
    if (parsedSrc?.protocol !== 'https:') return null;

    const hostname = normalizeHostname(parsedSrc.hostname);
    if (!ALLOWED_EMBED_HOSTS.has(hostname)) return null;

    const heightValue = getIframeAttribute(attributes, 'height');
    const height = heightValue ? Number.parseInt(heightValue, 10) : 415;
    if (!Number.isFinite(height) || height <= 0 || height > 2000) return null;

    const allow = getIframeAttribute(attributes, 'allow');
    const referrerPolicy = getIframeAttribute(attributes, 'referrerpolicy');
    const style = getIframeAttribute(attributes, 'style');
    const allowFullScreen = /\sallowfullscreen(?:\s|>|$)/i.test(attributes);

    return {
        src,
        height,
        allow,
        allowFullScreen: allowFullScreen || undefined,
        referrerPolicy,
        style,
    };
}

interface PlayerProps {
    html: string;
    isSpotify?: boolean;
}

export const Player = memo<PlayerProps>(function Player({ html, isSpotify = false }) {
    const iframe = useMemo(() => parseEmbedPlayerIframe(html), [html]);

    if (!iframe) return null;

    return (
        <div className="mt-4 w-full max-w-full text-sm">
            <div className={classNames('oembed-player', { 'spotify-player': isSpotify })}>
                <iframe
                    src={iframe.src}
                    width="100%"
                    height={iframe.height}
                    allow={iframe.allow}
                    allowFullScreen={iframe.allowFullScreen}
                    referrerPolicy={iframe.referrerPolicy as IframeHTMLAttributes<HTMLIFrameElement>['referrerPolicy']}
                    className="w-full border-0"
                    title="Embedded media player"
                />
            </div>
        </div>
    );
});
