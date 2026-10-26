'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLProps, memo, type ReactNode, useState } from 'react';

export type TokenRiskTone = 'danger' | 'warn' | 'success' | 'neutral';

export interface TokenRiskItem {
    title: string;
    description?: ReactNode;
}

interface TokenRiskCardProps extends HTMLProps<HTMLDivElement> {
    tone: TokenRiskTone;
    items: TokenRiskItem[];
}

const TONE_CLASS: Record<TokenRiskTone, string> = {
    danger: 'text-danger',
    warn: 'text-warn',
    success: 'text-success',
    neutral: 'text-main',
};

/** Token security findings as an accordion: one row per finding, click to expand its description. */
export const TokenRiskCard = memo<TokenRiskCardProps>(function TokenRiskCard({ tone, items, className, ...rest }) {
    const [expandedTitle, setExpandedTitle] = useState<string | null>(null);

    return (
        <div
            {...rest}
            className={cn(
                'divide-line border-line bg-primaryBottom text-main box-border flex w-fit min-w-[280px] max-w-[400px] flex-col divide-y overflow-hidden rounded-lg border',
                className,
            )}
        >
            {items.map(({ title, description }) => {
                const titleNode = <span className={cn('flex-1 font-bold', TONE_CLASS[tone])}>{title}</span>;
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
                                className={cn('text-second shrink-0 transition-transform', { 'rotate-180': expanded })}
                            />
                        </ClickableButton>
                        {/* Kept mounted so collapsed descriptions still count toward the card width. */}
                        <div
                            className={cn('grid transition-[grid-template-rows]', {
                                'grid-rows-[1fr]': expanded,
                                'invisible grid-rows-[0fr]': !expanded,
                            })}
                            aria-hidden={!expanded}
                        >
                            <div className="overflow-hidden">
                                <div className="text-secondary px-4 pb-3 text-sm">{description}</div>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
});
