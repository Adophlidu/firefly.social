import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { cn } from '@dimensiondev/utils/cn';
import { isSelfReference } from '@dimensiondev/utils/isLinkMatchingHost';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import type { OpenGraph } from '@dimensiondev/workers-oembed';
import { type ComponentType, memo, type MouseEvent, type ReactNode } from 'react';

import { PureLink, type PureLinkLinkProps } from '#/PureLink.js';

export interface OpenGraphCardLinkProps {
    href: string;
    target?: string;
    rel?: string;
    onClick?: (event: MouseEvent) => void;
    className?: string;
    children?: ReactNode;
}

export interface OpenGraphCardProps {
    og: OpenGraph;
    className?: string;
    /**
     * Renders a worker-declared large OG in the minimized horizontal layout
     * (120px image left, title/description/domain right). Set by the app when
     * the post surfaces its own media or other rich embeds. Ignored when
     * `!og.isLarge` or the OG has no image.
     */
    minimized?: boolean;
    /**
     * Renders the card anchor and, when the OG payload has no image, the
     * imageless `PureLink` fallback. Injected so this package stays
     * framework-agnostic; apps/web passes its Next.js link shim.
     */
    LinkComponent: ComponentType<OpenGraphCardLinkProps & PureLinkLinkProps>;
}

/**
 * Presentational OpenGraph link card (a.k.a. oembed card) for a timeline post.
 * `og.isLarge` switches between the hero layout and the compact side-thumbnail
 * layout; `minimized` squeezes a large OG into a horizontal card (image left,
 * text right) when the post surfaces its own media or other rich embeds;
 * without an image it degrades to `PureLink`, or renders nothing when
 * neither a title nor a description was parsed. The app owns the isLarge and
 * minimized decisions and the oembed fetch — see apps/web
 * `components/Oembed/Embed.tsx`.
 */
export const OpenGraphCard = memo<OpenGraphCardProps>(function OpenGraphCard({
    og,
    className,
    minimized,
    LinkComponent,
}) {
    const parsed = parseUrl(og.url);
    if (!parsed) return null;

    if (!og.image) {
        // Nothing parsed beyond the url: skip the card.
        if (!og.title && !og.description) return null;
        return (
            <PureLink
                url={og.url}
                title={og.title || og.site}
                description={og.description}
                className={cn('mt-2', className)}
                LinkComponent={LinkComponent}
            />
        );
    }

    const isMinimized = minimized === true && og.isLarge;

    return (
        <article className={cn('mt-4 max-w-full text-sm', className)}>
            <LinkComponent
                onClick={(event) => event.stopPropagation()}
                href={og.url}
                target={isSelfReference(og.url) ? '_self' : '_blank'}
                rel="noreferrer noopener"
            >
                <div className="border-line text-main rounded-xl border bg-white dark:bg-black">
                    {og.isLarge && !isMinimized ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            className="aspect-[16/9] w-full rounded-t-xl object-cover"
                            src={og.image.url}
                            width={og.image.width}
                            height={og.image.height}
                            alt=""
                            loading="lazy"
                        />
                    ) : null}
                    {isMinimized ? (
                        <div className="flex items-center gap-4">
                            {/* OG images come from arbitrary hosts, not the Next image allowlist. */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                className="h-[120px] w-auto max-w-[60%] shrink-0 rounded-l-xl object-cover"
                                src={og.image.url}
                                width={og.image.width}
                                height={og.image.height}
                                alt=""
                                loading="lazy"
                            />
                            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-2 pr-3 text-left">
                                <div className="text-main line-clamp-1 max-w-full text-base font-semibold first-letter:uppercase empty:hidden">
                                    {og.title || og.site}
                                </div>
                                {og.description ? (
                                    <div className="text-second line-clamp-3 max-w-full text-sm">{og.description}</div>
                                ) : null}
                                <div className="text-highlight flex items-center gap-1">
                                    <GlobeIcon className="size-4 shrink-0" aria-hidden="true" />
                                    <span className="line-clamp-1 max-w-full text-sm font-medium">
                                        {parsed.hostname || og.url}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center">
                            {!og.isLarge ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    className="border-line aspect-square h-[90px] shrink-0 rounded-l-xl border-r object-cover md:h-36"
                                    src={og.image.url}
                                    alt=""
                                    loading="lazy"
                                />
                            ) : null}
                            <div className="text-second truncate px-3 py-2 text-left">
                                <div className="text-main line-clamp-1 max-w-full text-base font-semibold first-letter:uppercase empty:hidden">
                                    {og.title || og.site}
                                </div>
                                <div className="text-highlight line-clamp-1 max-w-full text-sm font-medium">
                                    {parsed.hostname || og.url}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </LinkComponent>
        </article>
    );
});
