'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useCallback, useState } from 'react';

import type { KnowledgeCardData } from '#/knowledgeCardData.js';

export type { KnowledgeCardData, KnowledgeCardFact } from '#/knowledgeCardData.js';
export { parseKnowledgeCardPayload } from '#/knowledgeCardData.js';

export interface KnowledgeCardProps {
    data: KnowledgeCardData;
    className?: string;
}

/** Near-square images are logos and icons: fitted whole on the surface instead of cropped to 4:3. */
const SQUARE_RATIO = 1.15;

const Picture = memo(function Picture({ url, alt }: { url: string; alt: string }) {
    const resource = useResourceFallback([url]);
    const [square, setSquare] = useState(false);

    const measure = useCallback((image: HTMLImageElement | null) => {
        if (!image?.naturalWidth || !image.naturalHeight) return;
        const ratio = image.naturalWidth / image.naturalHeight;
        setSquare(ratio < SQUARE_RATIO && ratio > 1 / SQUARE_RATIO);
    }, []);

    if (resource.failed) return null;
    return (
        // Image search results come from any host, not the Next image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            // A cached image can finish before hydration and never fire onLoad: measure on mount too.
            ref={measure}
            src={resource.src}
            alt={alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={cn(
                'bg-lightBg aspect-[4/3] w-full min-w-0 shrink-0 grow-0 basis-56 rounded-2xl',
                square ? 'object-contain p-6' : 'object-cover',
                resource.loading ? 'animate-pulse' : undefined,
            )}
            onError={resource.onError}
            onLoad={(event) => {
                measure(event.currentTarget);
                resource.onLoad();
            }}
        />
    );
});

/**
 * A short profile of one thing: picture left, name and key facts right. The
 * two columns wrap into one at a phone's width, picture first.
 */
export const KnowledgeCard = memo(function KnowledgeCard({ data, className }: KnowledgeCardProps) {
    const { title, subtitle, image, facts, source } = data;

    return (
        <div className={cn('my-4 flex w-full min-w-0 flex-wrap items-start gap-x-6 gap-y-4', className)}>
            {image ? <Picture url={image.url} alt={image.alt} /> : null}
            <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
                {source ? (
                    <a
                        href={source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-main decoration-second/60 w-fit max-w-full break-words text-xl font-semibold leading-7 underline decoration-dotted underline-offset-4 hover:decoration-solid"
                    >
                        {title}
                    </a>
                ) : (
                    <div className="text-main break-words text-xl font-semibold leading-7">{title}</div>
                )}
                {subtitle ? <div className="text-second break-words text-sm leading-5">{subtitle}</div> : null}
                {facts.length ? (
                    <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
                        {facts.map((fact, index) => (
                            <li key={index} className="flex min-w-0 gap-2 text-base leading-6">
                                <span className="bg-second mt-2.5 size-1 shrink-0 rounded-full" />
                                <span className="min-w-0 break-words">
                                    <span className="text-second">{fact.label}</span>
                                    <span className="text-main ms-2">{fact.value}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : null}
            </div>
        </div>
    );
});
