import GhostHoleIcon from '@dimensiondev/assets/ghost.svg';
import type { ComponentType, ReactNode } from 'react';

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
            <div className="text-secondary flex grow flex-col items-center justify-center py-12">
                <GhostHoleIcon width={160} height={128} className="text-third" />
                <div className="mt-3 max-w-sm break-words px-4 text-center font-bold">
                    {text ? <div className="mt-10 text-sm">{text}</div> : null}
                    {search ? (
                        <LinkComponent
                            className="border-main text-medium text-main mt-3 inline-flex h-10 items-center justify-center rounded-full border px-5 transition-all hover:opacity-80"
                            href={search.href}
                        >
                            {search.text}
                        </LinkComponent>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
