import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import type { ReactElement } from 'react';

import { getSecurityMessages, TokenSecurityDetails } from '#/components/TokenProfile/TokenSecurityDetails.js';
import type { AddressSecurity, SecurityMessageLevel, TokenContractSecurity } from '#/providers/types/Security.js';

interface Props {
    level: SecurityMessageLevel | SecurityMessageLevel[];
    security: TokenContractSecurity | AddressSecurity;
    children: ReactElement<any>;
}

export function TokenSecurityTippy({ children, level, security }: Props) {
    const levels = Array.isArray(level) ? level : [level];
    if (!getSecurityMessages(security, levels).length) return children;

    const content =
        levels.length > 1 ? (
            <TokenSecurityDetails
                security={security}
                levels={levels}
                className="rounded-lg border border-line bg-primaryBottom p-4"
            />
        ) : (
            <TokenSecurityDetails security={security} levels={levels} />
        );

    return (
        <EntityHoverCard maxWidth={350} className="!max-w-none" content={content}>
            {children}
        </EntityHoverCard>
    );
}
