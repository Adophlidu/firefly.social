import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect } from 'react';
import { z } from 'zod';

import { CardsCashTokenIcon } from '#/components/Cards/CardsCashTokenIcon.js';
import { CardsCollectionList } from '#/components/Cards/CardsCollectionList.js';
import { CardsHistoryList } from '#/components/Cards/CardsHistoryList.js';
import { CARDS_HOME_PATH, trackCardsExploreClick } from '#/components/Cards/openCardsOnWeb.js';
import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { PortfolioCard } from '#/components/FireflyWallet/PortfolioCard.js';
import { TransferExploreButtons } from '#/components/FireflyWallet/TransferExploreButtons.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { UNDERLINE_TAB_ITEM_CLASS_NAME, UNDERLINE_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useCardsPortfolioValue } from '#/hooks/cards/useCardsPortfolioValue.js';

const CARDS_ACCOUNT_TABS = ['collections', 'history'] as const;

const cardsAccountSearchSchema = z.object({
    tab: z.enum(CARDS_ACCOUNT_TABS).optional().catch(undefined),
});

export const Route = createFileRoute('/cards/')({
    validateSearch: cardsAccountSearchSchema,
    component: CardsAccountPage,
});

const USD_PLACEHOLDER = '$--';

function trackPortfolioExplore() {
    trackCardsExploreClick();
}

/**
 * The Cards account page (Figma 1177:10555 / 1236:35701): Portfolio (cash + cards value) and Cash,
 * Transfer (Cards → Tokens) and Explore, then the Collections and History tabs, kept in `?tab=` so
 * back navigation restores the tab. There is no chart: the backend has no Cards series.
 */
function CardsAccountPage() {
    const navigate = useNavigate();
    const { tab = 'collections' } = Route.useSearch();
    const { cash, portfolio, isLoading } = useCardsPortfolioValue();

    useEffect(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_ACCOUNT_OPEN_SUCCESS, {});
    }, []);

    const onTabChange = useCallback(
        (value: string) => {
            navigate({
                to: '/cards',
                search: { tab: value === 'history' ? 'history' : undefined },
                replace: true,
                resetScroll: false,
            });
        },
        [navigate],
    );

    return (
        <div className="ui-v2 flex w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <NavigationBar
                className="sticky top-0 z-20 shrink-0 bg-ui-v2-surface-background"
                onBack={() => navigate({ to: '/', replace: true })}
            >
                <h1 className="text-lg font-semibold">
                    <Trans>Cards</Trans>
                </h1>
            </NavigationBar>
            <div className="flex w-full max-w-[800px] flex-col">
                <PortfolioCard
                    value={portfolio?.toFixed() ?? '0'}
                    formattedValue={portfolio ? undefined : USD_PLACEHOLDER}
                    isLoading={isLoading}
                    labelExtra={
                        <div className="flex items-center gap-1 whitespace-nowrap text-sm leading-5">
                            <span className="font-medium text-ui-v2-text-tertiary">
                                <Trans>Cash:</Trans>
                            </span>
                            <CardsCashTokenIcon />
                            <MaskedValue className="font-mono font-semibold text-ui-v2-text-primary">
                                {cash && !isLoading ? formatPortfolioUSD(cash) : USD_PLACEHOLDER}
                            </MaskedValue>
                        </div>
                    }
                    actions={
                        <TransferExploreButtons
                            account="cards"
                            explorePath={CARDS_HOME_PATH}
                            onExplore={trackPortfolioExplore}
                        />
                    }
                />
                <TabBar
                    value={tab}
                    onValueChange={onTabChange}
                    className="sticky top-11 z-10 mt-2 w-full border-b border-ui-v2-border-subtle bg-ui-v2-surface-background px-4"
                >
                    <TabBarList aria-label={t`Cards account`} className={cn(UNDERLINE_TAB_LIST_CLASS_NAME, 'w-full')}>
                        <TabBarItem value="collections" className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                            <Trans>Collections</Trans>
                        </TabBarItem>
                        <TabBarItem value="history" className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                            <Trans>History</Trans>
                        </TabBarItem>
                    </TabBarList>
                </TabBar>
                {tab === 'history' ? <CardsHistoryList /> : <CardsCollectionList showFilters className="pt-4" />}
            </div>
        </div>
    );
}
