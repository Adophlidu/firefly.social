import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Trans } from '@lingui/react/macro';
import type { ComponentType, MouseEvent, ReactNode } from 'react';

export interface AddressLinkLinkProps {
    href: string;
    target?: string;
    rel?: string;
    className?: string;
    onClick?: (event: MouseEvent) => void;
    children?: ReactNode;
}

export interface AddressLinkProps {
    addressLink?: string;
    size?: number;
    className?: string;
    LinkComponent: ComponentType<AddressLinkLinkProps>;
}

export function AddressLink({ addressLink, size = 16, className, LinkComponent }: AddressLinkProps) {
    if (!addressLink) return null;

    return (
        <Tooltip placement="top" content={<Trans>View on explorer</Trans>}>
            <LinkComponent
                href={addressLink}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
                onClick={(event) => event.stopPropagation()}
            >
                <ExternalLinkIcon width={size} height={size} />
            </LinkComponent>
        </Tooltip>
    );
}
