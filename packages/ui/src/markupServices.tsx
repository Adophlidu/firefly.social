'use client';

import type {
    AddressInline,
    CashtagInline,
    ChannelInline,
    HashtagInline,
    MentionInline,
    TokenRefInline,
    UrlInline,
} from '@dimensiondev/markup';
import { type ComponentType, createContext, type ReactNode, useContext } from 'react';

export interface MarkupLinkComponentProps {
    href: string;
    title?: string | null;
    className?: string;
    children: ReactNode;
}

/**
 * The app-provided behaviour behind a rendered {@link Document}. Tokens carry
 * identity; services carry data + navigation. Each app implements this (apps/web
 * wires resolveSocialMediaProvider / confirm-leaving Link / singleton-modal;
 * apps/chat its own; apps/dm uses {@link defaultMarkupServices}). See GH #10320.
 *
 * Every entity renderer is optional — omit one and its token renders as plain
 * styled text (or a plain link for `url`).
 */
export interface MarkupServices {
    /** Renders every explicit link and the fallback for `url` tokens. */
    LinkComponent: ComponentType<MarkupLinkComponentProps>;
    renderMention?: (mention: MentionInline) => ReactNode;
    renderCashtag?: (cashtag: CashtagInline) => ReactNode;
    renderHashtag?: (hashtag: HashtagInline) => ReactNode;
    renderChannel?: (channel: ChannelInline) => ReactNode;
    renderAddress?: (address: AddressInline) => ReactNode;
    renderTokenRef?: (token: TokenRefInline) => ReactNode;
    /** Map a bare/`t.co` URL token to its final href (sync; async resolution belongs in LinkComponent). */
    resolveUrl?: (url: UrlInline) => string;
    /** Full override for a `url` token — e.g. a `t.co` component that resolves asynchronously. */
    renderUrl?: (url: UrlInline) => ReactNode;
    /** Rewrite an image src (dStorage gateway, image proxy, …), or return `undefined` to drop the image. */
    resolveImageSrc?: (src: string) => string | undefined;
    /** Fired when an inline image is activated. */
    onImageActivate?: (info: { src: string; images: string[]; index: number }) => void;
}

function PlainLink({ href, title, className, children }: MarkupLinkComponentProps) {
    return (
        <a href={href} title={title ?? undefined} className={className} target="_blank" rel="noreferrer noopener">
            {children}
        </a>
    );
}

/** No data, no navigation guard — entity chips degrade to styled text / plain links. */
export const defaultMarkupServices: MarkupServices = {
    LinkComponent: PlainLink,
};

const MarkupServicesContext = createContext<MarkupServices>(defaultMarkupServices);

export const MarkupServicesProvider = MarkupServicesContext.Provider;

export function useMarkupServices(): MarkupServices {
    return useContext(MarkupServicesContext);
}
