'use client';

import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { Trans } from '@lingui/react/macro';
import { parseAsString, useQueryState } from 'nuqs';
import { memo, useMemo } from 'react';

import { useSportAccountTab } from '#/components/Prediction/PredictionMarketsAccountTab/SportAccountTabContext.js';
import {
    SportMarketGroupCard,
    type SportMarketSectionConfig,
} from '#/components/Prediction/Sport/SportMarketGroupCard.js';
import type { SportChartConfig } from '#/components/Prediction/Sport/SportPriceLineChart.js';
import { getSportMarketTabs, type SportMarketResolvedTab } from '#/helpers/prediction/sportMarketTabs.js';
import { MarketsAccountTabType } from '#/providers/prediction/polymarket/constants.js';
import type { BetsEventDataForUI, SportEventData } from '#/types/prediction.js';
import { SportMarketGroupType } from '#/types/prediction.js';

function getMainLineForSection(
    type: SportMarketGroupType,
    mainLines: { spreadsMainLine?: number; totalsMainLine?: number },
): number | undefined {
    if (type === SportMarketGroupType.Spread) return mainLines.spreadsMainLine;
    if (type === SportMarketGroupType.Total) return mainLines.totalsMainLine;
    return undefined;
}

/**
 * Convert resolved tab data into card-ready section configs.
 * The tab already contains resolved sections with their markets.
 */
function buildSections(
    tab: SportMarketResolvedTab | undefined,
    mainLines: { spreadsMainLine?: number; totalsMainLine?: number },
): SportMarketSectionConfig[] {
    if (!tab) return [];

    return tab.sections
        .filter((section) => section.markets.length > 0)
        .map((section, index) => ({
            key: `${tab.key}:section:${index}`,
            type: section.renderAs,
            title: section.title,
            markets: section.markets,
            mainLine: getMainLineForSection(section.renderAs, mainLines),
            mergeByLine: section.mergeByLine,
            renderAs: section.renderAs,
        }));
}

interface SportMarketsSectionProps {
    event: BetsEventDataForUI;
    sportData: SportEventData;
}

export const SportMarketsSection = memo(function SportMarketsSection({ event, sportData }: SportMarketsSectionProps) {
    const { homeTeam, awayTeam, isDraw, ended, spreadsMainLine, totalsMainLine, scores, winResult, penaltyShootout } =
        sportData;
    const disabled = !!ended || !!event.closed;
    const isEventEnded = !!sportData.ended || !!event.closed;

    // Account tabs (Positions / Open Orders) are appended to this bar on the sport surface;
    // the shell provides the account data via context. Null on non-sport surfaces.
    const accountApi = useSportAccountTab();
    const hasAccountTabs = !!accountApi?.hasAccountData;

    // Derive tabs directly from market data (data-driven via sportsMarketType patterns)
    const tabs = useMemo(
        () => getSportMarketTabs(event.markets, homeTeam, awayTeam),
        [event.markets, homeTeam, awayTeam],
    );

    // Filter to tabs with non-empty sections
    const visibleTabs = useMemo(() => tabs.filter((tab) => tab.sections.some((s) => s.markets.length > 0)), [tabs]);

    // Single URL param (`tab`) drives the whole bar: a sport tab key, or `positions`/`orders`.
    const [tab, setTab] = useQueryState('tab', parseAsString.withOptions({ clearOnDefault: true }));
    const isAccountTab = tab === MarketsAccountTabType.Positions || tab === MarketsAccountTabType.Orders;
    // Positions/Open Orders only count when the user actually has account data; otherwise the
    // value (if any) is ignored and we fall through to the default sport tab.
    const accountTabActive = isAccountTab && hasAccountTabs;

    const showTabBar = visibleTabs.length > 1 || hasAccountTabs;

    // Active sport tab: the `tab` value when it matches a sport tab, else the first one. Undefined
    // when no tab has markets (e.g. an ended event whose markets carry no sportsMarketType).
    const activeTab: SportMarketResolvedTab | undefined = visibleTabs.find((t) => t.key === tab) ?? visibleTabs[0];

    // The account tab to render: the one in the URL, or Positions when there is no sport tab to fall back to.
    const accountTab = accountTabActive ? tab : !activeTab && hasAccountTabs ? MarketsAccountTabType.Positions : null;

    // Build sections for active tab
    const sections = useMemo(
        () => buildSections(activeTab, { spreadsMainLine, totalsMainLine }),
        [activeTab, spreadsMainLine, totalsMainLine],
    );

    const chartConfig = useMemo<SportChartConfig>(() => {
        const allMoneyline = event.markets.filter((m) => m.sportsMarketType?.toLowerCase() === 'moneyline');
        const mergedMoneyline = allMoneyline[0];
        const chartMarkets = mergedMoneyline?.originalMoneylineMarkets || allMoneyline;
        return {
            moneylineMarkets: chartMarkets,
            isDraw,
            isEventEnded,
            endTime: event.endTime,
        };
    }, [event.markets, isDraw, isEventEnded, event.endTime]);

    const [activeKey, setActiveKey] = useQueryState('market', parseAsString.withOptions({ clearOnDefault: true }));
    const [line, setLine] = useQueryState('line', parseAsString.withOptions({ clearOnDefault: true }));
    const activeSectionKey = activeKey && sections.some((section) => section.key === activeKey) ? activeKey : undefined;

    // Combined bar value/onChange. Every selection just writes to the URL (`tab`); telemetry
    // for the account tabs is fired by the shell's onAccountTabSelect.
    const combinedValue = accountTab ?? activeTab?.key;
    const handleTabChange = (key: string) => {
        if (key === MarketsAccountTabType.Positions || key === MarketsAccountTabType.Orders) {
            accountApi?.onAccountTabSelect(key as MarketsAccountTabType.Positions | MarketsAccountTabType.Orders);
        }
        void setTab(key);
    };

    // Nothing to show: no sport market and no Positions / Open Orders.
    if (!activeTab && !accountTab) return null;

    return (
        <div className="flex flex-col gap-3 p-4">
            {showTabBar ? (
                <UnderlineTabs sticky={false} size="md" className="px-0">
                    {visibleTabs.map((tab) => (
                        <UnderlineTab
                            key={tab.key}
                            active={combinedValue === tab.key}
                            onClick={() => handleTabChange(tab.key)}
                        >
                            {tab.title}
                        </UnderlineTab>
                    ))}
                    {hasAccountTabs ? (
                        <>
                            <UnderlineTab
                                active={combinedValue === MarketsAccountTabType.Positions}
                                onClick={() => handleTabChange(MarketsAccountTabType.Positions)}
                            >
                                <Trans>Positions</Trans>
                            </UnderlineTab>
                            <UnderlineTab
                                active={combinedValue === MarketsAccountTabType.Orders}
                                onClick={() => handleTabChange(MarketsAccountTabType.Orders)}
                            >
                                <Trans>Open Orders</Trans>
                            </UnderlineTab>
                        </>
                    ) : null}
                </UnderlineTabs>
            ) : null}
            {accountTab && accountApi
                ? accountTab === MarketsAccountTabType.Positions
                    ? accountApi.positionsNode
                    : accountApi.ordersNode
                : sections.map((section) => (
                      <SportMarketGroupCard
                          key={section.key}
                          section={section}
                          homeTeam={homeTeam}
                          awayTeam={awayTeam}
                          showDraw={isDraw}
                          platform={event.platform}
                          disabled={disabled}
                          active={section.key === activeSectionKey}
                          onActivate={() => {
                              if (activeSectionKey === section.key) {
                                  void setActiveKey(null);
                                  void setLine(null);
                              } else {
                                  void setActiveKey(section.key);
                                  void setLine(null);
                              }
                          }}
                          lineKey={section.key === activeSectionKey ? line : undefined}
                          onLineChange={setLine}
                          config={chartConfig}
                          eventSlug={event.slug}
                          scores={scores}
                          winResult={winResult}
                          penaltyShootout={penaltyShootout}
                      />
                  ))}
        </div>
    );
});
