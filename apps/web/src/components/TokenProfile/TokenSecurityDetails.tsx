import { cn } from '@dimensiondev/utils/cn';
import { groupBy } from 'lodash-es';
import { memo } from 'react';

import { RiskCard } from '#/components/TokenProfile/RiskCard.js';
import type { AddressSecurity, SecurityMessageLevel, TokenContractSecurity } from '#/providers/types/Security.js';

type Security = TokenContractSecurity | AddressSecurity;

export function getSecurityMessages(security: Security, levels: SecurityMessageLevel[]) {
    return security.message_list?.filter((rule) => levels.includes(rule.level) && rule.condition(security)) ?? [];
}

interface Props {
    security: Security;
    levels: SecurityMessageLevel[];
    className?: string;
    cardClassName?: string;
}

/** The matched security findings, one risk card per level. */
export const TokenSecurityDetails = memo<Props>(function TokenSecurityDetails({
    security,
    levels,
    className,
    cardClassName,
}) {
    const matched = getSecurityMessages(security, levels);
    if (!matched.length) return null;

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            {Object.values(groupBy(matched, 'level')).map((group) => (
                <RiskCard
                    key={group[0].level}
                    level={group[0].level}
                    security={security}
                    messages={group}
                    className={cardClassName}
                />
            ))}
        </div>
    );
});
