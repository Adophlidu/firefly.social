import { classNames } from '@dimensiondev/utils/classNames';
import type { FrameV2 } from '@dimensiondev/workers-frame';
import { type ComponentType, memo, type SyntheticEvent } from 'react';

import { ClickableButton } from '#/ClickableButton.js';
import { FootnoteLink, type FootnoteLinkLinkProps } from '#/FootnoteLink.js';

/** Mirrors the Farcaster host's `setPrimaryButton` payload the app forwards in. */
export interface MiniAppPrimaryButton {
    text?: string;
    hidden?: boolean;
    disabled?: boolean;
    loading?: boolean;
}

export interface MiniAppCardProps {
    frame: FrameV2;
    /** Live primary-button state pushed by the running mini app; omit before it loads. */
    primaryButton?: MiniAppPrimaryButton | null;
    /** Swapped in when the hero image fails to load. */
    fallbackSrc?: string;
    onOpen?: () => void;
    className?: string;
    LinkComponent: ComponentType<FootnoteLinkLinkProps>;
}

function resolveButtonLabel(frame: FrameV2, primaryButton?: MiniAppPrimaryButton | null) {
    return (
        primaryButton?.text ||
        frame.button.title ||
        frame.x_manifest?.frame.buttonTitle ||
        frame.button.action.name ||
        'Open'
    );
}

/**
 * Presentational Farcaster mini app (Frame V2) card for a timeline post — the
 * splash-tinted hero, the primary launch button, and the source footnote. The
 * app wires the Farcaster frame host, the viewer modal, and the login guard
 * around it; see apps/web `components/Frame/V2/Card.tsx`.
 */
export const MiniAppCard = memo<MiniAppCardProps>(function MiniAppCard({
    frame,
    primaryButton,
    fallbackSrc,
    onOpen,
    className,
    LinkComponent,
}) {
    const label = resolveButtonLabel(frame, primaryButton);
    const src = frame.imageUrl ?? frame.x_manifest?.frame.imageUrl ?? fallbackSrc;

    const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
        if (!fallbackSrc || event.currentTarget.src.endsWith(fallbackSrc)) return;
        event.currentTarget.src = fallbackSrc;
    };

    return (
        <div className={classNames('flex flex-col', className)} data-prevent-progress="true">
            <div className="flex flex-col overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    className="h-auto w-full"
                    style={{
                        backgroundColor: frame.button.action.splashBackgroundColor,
                        aspectRatio: '1.5 / 1',
                        objectFit: 'cover',
                        objectPosition: 'center center',
                    }}
                    src={src}
                    alt={frame.x_url}
                    loading="lazy"
                    onError={handleError}
                />
                {primaryButton?.hidden ? null : (
                    <ClickableButton
                        className="bg-lightBg text-lightHighlight dark:bg-fireflyBrand px-1 py-3 font-bold dark:text-white"
                        disabled={primaryButton?.loading || primaryButton?.disabled}
                        onClick={onOpen}
                        aria-label={label}
                    >
                        {label}
                    </ClickableButton>
                )}
            </div>
            <FootnoteLink href={frame.x_url} LinkComponent={LinkComponent} />
        </div>
    );
});
