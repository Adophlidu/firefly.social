import LinkIcon from '@dimensiondev/assets/link-square.svg';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import type { ComponentType, MouseEvent, ReactNode } from 'react';

export interface AddressLinkLinkProps {
    href: string;
    target?: string;
    rel?: string;
    onClick?: (event: MouseEvent) => void;
    children?: ReactNode;
}

export interface AddressLinkProps {
    addressLink?: string;
    size?: number;
    tooltipContent: ReactNode;
    LinkComponent: ComponentType<AddressLinkLinkProps>;
}

export function AddressLink({ addressLink, size = 16, tooltipContent, LinkComponent }: AddressLinkProps) {
    if (!addressLink) return null;

    return (
        <Tooltip placement="top" content={tooltipContent}>
            <LinkComponent
                href={addressLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => event.stopPropagation()}
            >
                <LinkIcon width={size} height={size} />
            </LinkComponent>
        </Tooltip>
    );
}
