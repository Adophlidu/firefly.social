import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { UNDERLINE_TAB_ITEM_CLASS_NAME, UNDERLINE_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';

export const TokenCategory = {
    Crypto: 'crypto',
    TokenizedStock: 'tokenized-stock',
} as const;

export type TokenCategoryValue = (typeof TokenCategory)[keyof typeof TokenCategory];

export interface TokenCategoryTabsProps {
    value: TokenCategoryValue;
    onValueChange: (value: TokenCategoryValue) => void;
    className?: string;
}

export const TokenCategoryTabs = memo(function TokenCategoryTabs({
    value,
    onValueChange,
    className,
}: TokenCategoryTabsProps) {
    const handleValueChange = useCallback(
        (nextValue: string) => {
            if (nextValue === TokenCategory.Crypto || nextValue === TokenCategory.TokenizedStock) {
                onValueChange(nextValue);
            }
        },
        [onValueChange],
    );

    return (
        <TabBar value={value} onValueChange={handleValueChange} className={cn('w-full', className)}>
            <TabBarList
                aria-label={t`Token categories`}
                className={cn(UNDERLINE_TAB_LIST_CLASS_NAME, 'ml-0 w-full border-b border-ui-v2-border-subtle px-1')}
            >
                <TabBarItem value={TokenCategory.Crypto} className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                    <Trans>Crypto</Trans>
                </TabBarItem>
                <TabBarItem value={TokenCategory.TokenizedStock} className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                    <Trans>Tokenized stock</Trans>
                </TabBarItem>
            </TabBarList>
        </TabBar>
    );
});
