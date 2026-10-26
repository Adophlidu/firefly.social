import { TokenRiskCard, type TokenRiskTone } from '@dimensiondev/ui/TokenRiskCard';
import { type HTMLProps, memo } from 'react';

import {
    type AddressSecurity,
    type SecurityMessage,
    SecurityMessageLevel,
    type TokenContractSecurity,
} from '#/providers/types/Security.js';

interface RiskCardProps extends Omit<HTMLProps<HTMLDivElement>, 'security'> {
    level: SecurityMessageLevel;
    messages: Array<SecurityMessage<TokenContractSecurity | AddressSecurity>>;
    security: TokenContractSecurity | AddressSecurity;
}

const LEVEL_TONE: Record<SecurityMessageLevel, TokenRiskTone> = {
    [SecurityMessageLevel.High]: 'danger',
    [SecurityMessageLevel.Medium]: 'warn',
    [SecurityMessageLevel.Safe]: 'success',
    [SecurityMessageLevel.Info]: 'neutral',
};

export const RiskCard = memo<RiskCardProps>(function RiskCard({ level, messages, security, ...rest }) {
    const items = messages.map((message) => ({
        title: message.title(security),
        description: message.message(security),
    }));

    return <TokenRiskCard {...rest} tone={LEVEL_TONE[level]} items={items} />;
});
