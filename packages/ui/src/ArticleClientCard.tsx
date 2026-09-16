'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { type HTMLAttributes, memo, useEffect, useState } from 'react';

import type { ArticleCardData, ArticleCardTarget } from '#/articleCardData.js';
import { fetchArticleCard } from '#/articleCardFetch.js';

export type { ArticleCardData, ArticleCardTarget } from '#/articleCardData.js';
export { parseArticleCardPayload } from '#/articleCardData.js';
export { fetchArticleCard } from '#/articleCardFetch.js';

export interface ArticleClientCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    target: ArticleCardTarget;
    /** Skip the fetch and render this data directly (demos, tests). */
    data?: ArticleCardData;
    /** Force the skeleton. */
    pending?: boolean;
    /** Force the error state. */
    error?: boolean;
}

function Cover({ src, title }: { src: string; title: string }) {
    const resource = useResourceFallback([src]);
    if (resource.failed) return null;
    return (
        // Article covers come from Mirror / Paragraph / Firefly, not the Next image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={resource.src}
            alt={title}
            className="bg-bg mb-2 aspect-[2/1] w-full rounded-lg border object-cover"
            onError={resource.onError}
            onLoad={resource.onLoad}
        />
    );
}

function AuthorAvatar({ src, name }: { src?: string; name: string }) {
    const resource = useResourceFallback([src]);
    if (!src || resource.failed) {
        return (
            <span className="bg-bg text-second flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold">
                {name.slice(0, 1).toUpperCase() || '?'}
            </span>
        );
    }
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={resource.src}
            alt=""
            className="bg-secondary size-5 shrink-0 rounded-full border object-cover"
            onError={resource.onError}
            onLoad={resource.onLoad}
        />
    );
}

export const ArticleClientCard = memo(function ArticleClientCard({
    target,
    data: dataProp,
    pending: pendingProp = false,
    error: errorProp = false,
    className,
    ...rest
}: ArticleClientCardProps) {
    const shouldFetch = dataProp === undefined;
    const [reloadKey, setReloadKey] = useState(0);
    const [state, setState] = useState<{ pending: boolean; data?: ArticleCardData; error: boolean }>({
        pending: shouldFetch,
        error: false,
    });

    const { id } = target;

    useEffect(() => {
        if (!shouldFetch) return;
        const controller = new AbortController();
        setState({ pending: true, error: false });
        void fetchArticleCard({ id }, controller.signal).then(
            (next) => {
                setState({ pending: false, data: next ?? undefined, error: !next });
            },
            (fetchError: unknown) => {
                if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return;
                setState({ pending: false, error: true });
            },
        );
        return () => {
            controller.abort();
        };
    }, [shouldFetch, reloadKey, id]);

    const data = dataProp ?? state.data;
    const pending = pendingProp || (shouldFetch && state.pending);
    const error = errorProp || (shouldFetch && state.error);

    const shellClass = classNames(
        'border-line bg-lightBg my-4 block w-full min-w-0 overflow-hidden rounded-2xl border p-3',
        className,
    );

    if (pending) {
        return (
            <div {...rest} className={classNames(shellClass, 'animate-pulse')}>
                <span className="bg-bg mb-2 block aspect-[2/1] w-full rounded-lg" />
                <span className="bg-bg block h-4 w-3/4 rounded" />
                <span className="bg-bg mt-2 block h-3 w-full rounded" />
                <span className="bg-bg mt-3 block h-3 w-1/3 rounded" />
            </div>
        );
    }

    if (error || !data) {
        return (
            <div {...rest} className={shellClass}>
                <div className="text-second flex flex-col items-center justify-center gap-2 py-4 text-sm">
                    <Trans>Couldn’t load this article</Trans>
                    {shouldFetch ? (
                        <ClickableButton
                            className="text-main border-line rounded-lg border px-3 py-1 text-sm font-bold"
                            onClick={() => setReloadKey((key) => key + 1)}
                        >
                            <Trans>Retry</Trans>
                        </ClickableButton>
                    ) : null}
                </div>
            </div>
        );
    }

    const metaParts = [
        data.author,
        data.platform,
        data.timestamp ? dayjs(data.timestamp).format('MMM D, YYYY') : undefined,
    ].filter(Boolean);

    return (
        <a
            {...rest}
            href={data.href}
            target="_blank"
            rel="noopener noreferrer"
            className={classNames(shellClass, 'hover:border-main transition-colors')}
        >
            {data.cover ? <Cover src={data.cover} title={data.title} /> : null}
            <span className="text-main line-clamp-2 text-sm font-bold leading-5">{data.title}</span>
            {data.excerpt ? (
                <span className="text-second mt-1 line-clamp-2 text-sm leading-5">{data.excerpt}</span>
            ) : null}
            <span className="text-second mt-2 flex items-center gap-1.5 text-xs leading-4">
                <AuthorAvatar src={data.authorAvatar} name={data.author} />
                <span className="truncate">{metaParts.join(' · ')}</span>
            </span>
        </a>
    );
});
