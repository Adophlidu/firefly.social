import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { SECOND_TAB_ITEM_CLASS_NAME, SECOND_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';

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
        <TabBar value={value} onValueChange={handleValueChange} className={classNames('w-full', className)}>
            <TabBarList
                aria-label={t`Token categories`}
                className={classNames(
                    SECOND_TAB_LIST_CLASS_NAME,
                    'h-[38px] w-full gap-5 border-b border-ui-v2-border-subtle px-4',
                )}
            >
                <TabBarItem
                    value={TokenCategory.Crypto}
                    className={classNames(
                        SECOND_TAB_ITEM_CLASS_NAME,
                        'h-[38px] flex-none border-b-[3px] px-0 text-[15px] font-medium leading-[22px] hover:text-ui-v2-text-primary data-[state=active]:border-ui-v2-text-accent data-[state=active]:font-semibold data-[state=active]:text-ui-v2-text-primary data-[state=inactive]:text-ui-v2-text-tertiary',
                    )}
                >
                    <Trans>Crypto</Trans>
                </TabBarItem>
                <TabBarItem
                    value={TokenCategory.TokenizedStock}
                    className={classNames(
                        SECOND_TAB_ITEM_CLASS_NAME,
                        'h-[38px] flex-none border-b-[3px] px-0 text-[15px] font-medium leading-[22px] hover:text-ui-v2-text-primary data-[state=active]:border-ui-v2-text-accent data-[state=active]:font-semibold data-[state=active]:text-ui-v2-text-primary data-[state=inactive]:text-ui-v2-text-tertiary',
                    )}
                >
                    <Trans>Tokenized stock</Trans>
                </TabBarItem>
            </TabBarList>
        </TabBar>
    );
});
