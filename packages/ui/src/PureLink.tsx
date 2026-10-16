import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import type { ComponentType, MouseEvent, ReactNode } from 'react';
import { memo } from 'react';

export interface PureLinkLinkProps {
    href: string;
    target?: string;
    onClick?: (event: MouseEvent) => void;
    rel?: string;
    className?: string;
    children?: ReactNode;
}

export interface PureLinkProps {
    url: string;
    title?: string | null;
    description?: string | null;
    className?: string;
    LinkComponent: ComponentType<PureLinkLinkProps>;
}

export const PureLink = memo<PureLinkProps>(function PureLink({ url, title, description, className, LinkComponent }) {
    const domain = parseUrl(url)?.hostname;

    return (
        <LinkComponent
            href={url}
            target="_blank"
            onClick={(event) => event.stopPropagation()}
            rel="nofollow noopener noreferrer"
            className={classNames(
                'border-secondaryLine flex h-[120px] gap-4 overflow-hidden rounded-2xl border',
                className,
            )}
        >
            <div className="bg-lightBg flex aspect-square h-full shrink-0 items-center justify-center">
                <LinkIcon color="#4c4aa9" width={56} height={56} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-1 pr-4">
                {title ? (
                    <h1 className="text-main line-clamp-2 max-w-full text-base font-semibold first-letter:uppercase">
                        {title}
                    </h1>
                ) : null}
                {description ? (
                    <div className="text-second line-clamp-1 max-w-full text-sm font-normal">{description}</div>
                ) : null}
                <div className="text-highlight line-clamp-1 max-w-full text-sm font-medium">{domain}</div>
            </div>
        </LinkComponent>
    );
});
