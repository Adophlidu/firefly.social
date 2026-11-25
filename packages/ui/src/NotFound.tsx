import type { ComponentType, ReactNode } from 'react';

import { NoResultsFallback } from '#/NoResultsFallback.js';

export interface NotFoundLinkProps {
    href: string;
    className?: string;
    children?: ReactNode;
}

export interface NotFoundProps {
    text?: ReactNode;
    /** Sticky header shown above the empty state; omit for no header. */
    header?: { backButton: ReactNode; title: ReactNode };
    search?: {
        text: ReactNode;
        href: string;
    };
    LinkComponent: ComponentType<NotFoundLinkProps>;
}

export function NotFound({ text, header, search, LinkComponent }: NotFoundProps) {
    return (
        <div className="flex grow flex-col">
            {header ? (
                <div className="border-line bg-primaryBottom sticky top-0 z-30 flex h-[60px] items-center justify-between border-b px-4">
                    <div className="flex items-center gap-7">
                        {header.backButton}
                        <span className="text-lightMain text-xl font-black">{header.title}</span>
                    </div>
                </div>
            ) : null}
            <NoResultsFallback
                fill
                className="px-4 py-12"
                message={text}
                action={
                    search ? (
                        <LinkComponent
                            className="border-main text-medium text-main inline-flex h-10 items-center justify-center rounded-full border px-5 font-bold transition-all hover:opacity-80"
                            href={search.href}
                        >
                            {search.text}
                        </LinkComponent>
                    ) : undefined
                }
            />
        </div>
    );
}
