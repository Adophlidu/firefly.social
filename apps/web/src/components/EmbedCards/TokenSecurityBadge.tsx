import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { compact } from 'lodash-es';
import { memo } from 'react';

import { TokenSecurityTippy } from '#/components/TokenProfile/TokenSecurityTippy.js';
import { type AddressSecurity, SecurityMessageLevel, type TokenContractSecurity } from '#/providers/types/Security.js';

type Security = TokenContractSecurity | AddressSecurity;

/** The levels worth flagging for this address: high risks first, then attention items. */
export function getSecurityBadgeLevels(security: Security) {
    const { warn_item_quantity: attentionFactors = 0, risk_item_quantity: riskyFactors = 0 } = security;
    return compact([
        riskyFactors ? SecurityMessageLevel.High : null,
        attentionFactors ? SecurityMessageLevel.Medium : null,
    ]);
}

export const SecurityBadgeIcon = memo<{ levels: SecurityMessageLevel[] }>(function SecurityBadgeIcon({ levels }) {
    if (levels.includes(SecurityMessageLevel.High))
        return <AlertCircleIcon variant="filled" color="#ff3545" width={16} height={16} className="shrink-0" />;
    if (levels.includes(SecurityMessageLevel.Medium))
        return <AlertCircleIcon width={16} height={16} className="shrink-0 text-warn" />;
    return null;
});

export const SecurityBadge = memo<{ security?: Security }>(function SecurityBadge({ security }) {
    if (!security) return null;

    const levels = getSecurityBadgeLevels(security);
    if (!levels.length) return null;

    return (
        <TokenSecurityTippy security={security} level={levels}>
            <div className="flex items-center">
                <SecurityBadgeIcon levels={levels} />
            </div>
        </TokenSecurityTippy>
    );
});
