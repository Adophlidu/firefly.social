import type { ComponentType, MouseEvent, ReactNode } from 'react';

export interface ConditionalLinkProps {
    href: string | null;
    children: ReactNode;
    className: string;
    target?: string;
    onClick?: () => void;
    LinkComponent: ComponentType<ConditionalLinkLinkProps>;
}

export interface ConditionalLinkLinkProps {
    href: string;
    onClick?: (event: MouseEvent) => void;
    className?: string;
    target?: string;
    children?: ReactNode;
}

export function ConditionalLink({ href, children, className, target, onClick, LinkComponent }: ConditionalLinkProps) {
    return href ? (
        <LinkComponent
            href={href}
            onClick={(event) => {
                event.stopPropagation();
                onClick?.();
            }}
            className={className}
            target={target}
        >
            {children}
        </LinkComponent>
    ) : (
        <span className={className}>{children}</span>
    );
}
