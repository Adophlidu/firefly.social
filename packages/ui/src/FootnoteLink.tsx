import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { type ComponentType, memo, type MouseEvent, type ReactNode } from 'react';

export interface FootnoteLinkLinkProps {
    href: string;
    target?: string;
    onClick?: (event: MouseEvent) => void;
    className?: string;
    children?: ReactNode;
}

export interface FootnoteLinkProps {
    href: string;
    LinkComponent: ComponentType<FootnoteLinkLinkProps>;
}

export const FootnoteLink = memo<FootnoteLinkProps>(function FootnoteLink({ href, LinkComponent }) {
    const parsed = parseUrl(href);
    if (!parsed?.hostname) return null;

    return (
        <LinkComponent
            href={href}
            target="_blank"
            onClick={(event) => event.stopPropagation()}
            className="text-secondary mt-1 ml-auto flex justify-end text-sm hover:underline"
        >
            {parsed.hostname}
        </LinkComponent>
    );
});
