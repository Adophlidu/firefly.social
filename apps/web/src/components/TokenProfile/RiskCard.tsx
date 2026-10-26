import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLProps, memo, useState } from 'react';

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

export const RiskCard = memo<RiskCardProps>(function RiskCard({ level, messages, security, ...rest }) {
    const [expandedTitle, setExpandedTitle] = useState<string | null>(null);

    const textColor = {
        'text-warn': level === SecurityMessageLevel.Medium,
        'text-danger': level === SecurityMessageLevel.High,
        'text-success': level === SecurityMessageLevel.Safe,
    };

    return (
        <div
            {...rest}
            className={cn(
                'box-border flex w-[568px] flex-col divide-y divide-line overflow-hidden rounded-lg border border-line bg-primaryBottom text-main',
                rest.className,
            )}
        >
            {messages.map((message) => {
                const title = message.title(security);
                const description = message.message(security);
                const titleNode = <span className={cn('flex-1 font-bold', textColor)}>{title}</span>;
                if (!description) {
                    return (
                        <div key={title} className="px-4 py-3">
                            {titleNode}
                        </div>
                    );
                }

                const expanded = expandedTitle === title;
                return (
                    <div key={title} className="flex flex-col">
                        <ClickableButton
                            className="flex w-full items-center gap-2 px-4 py-3 text-left"
                            aria-expanded={expanded}
                            onClick={() => setExpandedTitle(expanded ? null : title)}
                        >
                            {titleNode}
                            <ChevronDownIcon
                                width={16}
                                height={16}
                                className={cn('shrink-0 text-second transition-transform', { 'rotate-180': expanded })}
                            />
                        </ClickableButton>
                        {expanded ? <div className="px-4 pb-3 text-sm text-secondary">{description}</div> : null}
                    </div>
                );
            })}
        </div>
    );
});
