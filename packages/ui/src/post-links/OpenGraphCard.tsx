import { classNames } from '@dimensiondev/utils/classNames';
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
     * Renders the card anchor and, when the OG payload has no image, the
     * imageless `PureLink` fallback. Injected so this package stays
     * framework-agnostic; apps/web passes its Next.js link shim.
     */
    LinkComponent: ComponentType<OpenGraphCardLinkProps & PureLinkLinkProps>;
}

/**
 * Presentational OpenGraph link card (a.k.a. oembed card) for a timeline post.
 * `og.isLarge` switches between the hero layout and the compact side-thumbnail
 * layout; without an image it degrades to `PureLink`. The app owns the
 * isLarge decision and the oembed fetch — see apps/web
 * `components/Oembed/Embed.tsx`.
 */
export const OpenGraphCard = memo<OpenGraphCardProps>(function OpenGraphCard({ og, className, LinkComponent }) {
    const parsed = parseUrl(og.url);
    if (!parsed) return null;

    if (!og.image) {
        return (
            <PureLink
                url={og.url}
                title={og.title || og.site}
                description={og.description}
                className={classNames('mt-2', className)}
                LinkComponent={LinkComponent}
            />
        );
    }

    return (
        <article className={classNames('mt-4 max-w-full text-sm', className)}>
            <LinkComponent
                onClick={(event) => event.stopPropagation()}
                href={og.url}
                target={isSelfReference(og.url) ? '_self' : '_blank'}
                rel="noreferrer noopener"
            >
                <div className="border-line text-main rounded-xl border bg-white dark:bg-black">
                    {og.isLarge ? (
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
                </div>
            </LinkComponent>
        </article>
    );
});
