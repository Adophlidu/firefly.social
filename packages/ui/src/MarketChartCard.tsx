'use client';

import { BanknoteIcon } from '@dimensiondev/icons/BanknoteIcon';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { ChartLineIcon } from '@dimensiondev/icons/ChartLineIcon';
import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import type { IconComponent } from '@dimensiondev/icons/createIcon';
import { CubeIcon } from '@dimensiondev/icons/CubeIcon';
import { DollarCircleIcon } from '@dimensiondev/icons/DollarCircleIcon';
import { GaugeIcon } from '@dimensiondev/icons/GaugeIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { LayersIcon } from '@dimensiondev/icons/LayersIcon';
import { Badge, type BadgeTone } from '@dimensiondev/ui/Badge';
import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { lazy, memo, type ReactNode, Suspense, useId, useMemo, useState } from 'react';

import { ClientCardFigure, ClientCardHeader } from '#/ClientCard.js';
import {
    formatMarketDelta,
    formatMarketInterval,
    formatMarketPercent,
    formatMarketRange,
    formatMarketTime,
    formatMarketValue,
    latestRowIndex,
    type MarketChart,
    type MarketChartCategory,
    marketChartCategory,
    marketChartInterval,
    marketChartPanels,
    type MarketChartRow,
    marketChartTitle,
    type MarketPanel,
    marketPanelRows,
    marketSeriesChange,
    marketSeriesColor,
    marketSeriesLabel,
    marketSeriesSum,
    type MarketTone,
    marketZoneAt,
    panelHeadlineSeries,
} from '#/marketChart.js';

const LazyMarketChartPlot = lazy(() =>
    import('#/MarketChartPlot.js').then((module) => ({ default: module.MarketChartPlot })),
);

const CATEGORY_ICONS: Readonly<Record<MarketChartCategory, IconComponent>> = {
    market: ChartBarIcon,
    sentiment: GaugeIcon,
    stablecoins: DollarCircleIcon,
    etf: BanknoteIcon,
    derivatives: ChartLineIcon,
    network: CubeIcon,
    staking: LayersIcon,
};

const TONE_BADGES: Readonly<Record<MarketTone, BadgeTone>> = {
    success: 'success',
    highlight: 'highlight',
    neutral: 'neutral',
    warn: 'warn',
    danger: 'danger',
};

function useCategoryLabel(category: MarketChartCategory) {
    const { t } = useLingui();
    switch (category) {
        case 'market':
            return t`Market`;
        case 'sentiment':
            return t`Sentiment`;
        case 'stablecoins':
            return t`Stablecoins`;
        case 'etf':
            return t`ETFs`;
        case 'derivatives':
            return t`Derivatives`;
        case 'network':
            return t`Bitcoin network`;
        case 'staking':
            return t`ETH staking`;
    }
}

interface LegendItem {
    series: string;
    color: string;
    /** Dashed swatch for the price overlay. */
    dashed?: boolean;
    value: string;
}

/** The series a panel shows in its legend, each with its value at the active row. */
function legendItems(panel: MarketPanel, row: MarketChartRow | undefined, locale: string): LegendItem[] {
    const { view } = panel;
    const show = (series: string) => {
        const value = row?.[series];
        return value === undefined ? '–' : formatMarketValue(value, locale);
    };
    const items: LegendItem[] = [];
    const line = 'rgb(var(--color-highlight))';

    switch (view.kind) {
        case 'level':
            if (view.volume) {
                items.push({ series: view.series, color: line, value: show(view.series) });
                items.push({ series: view.volume, color: 'var(--color-second)', value: show(view.volume) });
            }
            break;
        case 'flow':
            if (view.balance) {
                items.push({ series: view.balance, color: line, value: show(view.balance) });
            }
            break;
        case 'count':
            items.push({ series: view.average, color: line, value: show(view.average) });
            break;
        case 'spread':
            view.series.forEach((series, index) => {
                items.push({ series, color: marketSeriesColor(series, index), value: show(series) });
            });
            break;
        case 'composition': {
            const total = row?.[view.total];
            view.series.forEach((series, index) => {
                const value = row?.[series];
                items.push({
                    series,
                    color: marketSeriesColor(series, index),
                    value: value === undefined || !total ? '–' : formatMarketPercent(value / total, locale),
                });
            });
            break;
        }
        case 'share':
        case 'zones':
            break;
    }

    if (panel.price)
        items.push({ series: panel.price, color: 'var(--color-second)', dashed: true, value: show(panel.price) });
    return items;
}

function Swatch({ color, dashed }: { color: string; dashed?: boolean }) {
    return dashed ? (
        <span className="w-3 shrink-0 border-t border-dashed" style={{ borderColor: color }} />
    ) : (
        <span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
    );
}

function Change({ up, children }: { up: boolean; children: ReactNode }) {
    return (
        <span className={cn('flex items-center tabular-nums', up ? 'text-success' : 'text-fail')}>
            <ChevronUpIcon width={16} height={16} className={up ? undefined : 'rotate-180'} />
            {children}
        </span>
    );
}

/** One market-wide time series the agent read with `market_data`, drawn from the tool result. */
export const MarketChartCard = memo(function MarketChartCard({ chart }: { chart: MarketChart }) {
    const { i18n, t } = useLingui();
    const locale = i18n.locale;
    const aboutId = useId();
    const panels = useMemo(() => marketChartPanels(chart), [chart]);
    const [panelId, setPanelId] = useState(panels[0]!.id);
    const panel = panels.find((item) => item.id === panelId) ?? panels[0]!;
    const rows = useMemo(() => marketPanelRows(chart.rows, panel), [chart.rows, panel]);
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const [highlighted, setHighlighted] = useState<string | null>(null);
    const [aboutOpen, setAboutOpen] = useState(false);

    const category = marketChartCategory(chart.chart);
    const categoryLabel = useCategoryLabel(category);
    const CategoryIcon = CATEGORY_ICONS[category];
    const interval = marketChartInterval(chart.rows);
    const first = chart.rows[0]!;
    const last = chart.rows[chart.rows.length - 1]!;
    const subtitle = [
        categoryLabel,
        interval ? formatMarketInterval(interval, locale) : null,
        formatMarketRange(first.time, last.time, locale),
    ]
        .filter(Boolean)
        .join(' · ');

    const { view } = panel;
    const series = panelHeadlineSeries(view, highlighted);
    const index = hoverIndex !== null && rows[hoverIndex] ? hoverIndex : latestRowIndex(rows, series);
    const row = rows[index];
    const value = row?.[series];
    const percent = view.kind === 'share';
    const format = (amount: number) =>
        percent ? formatMarketPercent(amount, locale) : formatMarketValue(amount, locale);
    const change = view.kind === 'flow' ? null : marketSeriesChange(rows, series, index);
    // A rate or ratio swinging around its baseline has no meaningful percent change.
    const showPercent = view.kind !== 'share' && view.kind !== 'spread';
    const periodNet = view.kind === 'flow' ? marketSeriesSum(rows, view.series) : null;
    const zone = view.kind === 'zones' && value !== undefined ? marketZoneAt(view.zones, value) : null;
    const legend = legendItems(panel, row, locale);
    const rest = view.kind === 'share' && view.rest ? row?.[view.rest] : undefined;

    const selectPanel = (id: string) => {
        setPanelId(id);
        setHoverIndex(null);
        setHighlighted(null);
    };

    return (
        <CardSurface fullWidth className="max-w-xl">
            <div className="flex flex-col gap-3 p-3">
                <div className="flex flex-col gap-2">
                    <ClientCardHeader
                        media={
                            <span className="bg-bg text-main flex size-10 shrink-0 items-center justify-center rounded-lg">
                                <CategoryIcon className="size-5" />
                            </span>
                        }
                        title={marketChartTitle(chart.chart)}
                        titleLines={2}
                        subtitle={subtitle}
                        trailing={
                            <div className="flex shrink-0 items-center gap-1">
                                {chart.stale ? (
                                    <Badge
                                        tone="warn"
                                        title={t`This data could not be refreshed and may be out of date.`}
                                    >
                                        <Trans>Stale</Trans>
                                    </Badge>
                                ) : null}
                                {chart.about ? (
                                    <IconButton
                                        icon={InfoCircleIcon}
                                        label={t`About this chart`}
                                        size="sm"
                                        className={aboutOpen ? 'text-main bg-lightBg' : 'text-second'}
                                        aria-expanded={aboutOpen}
                                        aria-controls={aboutId}
                                        onClick={() => setAboutOpen((open) => !open)}
                                    />
                                ) : null}
                            </div>
                        }
                    />
                    {chart.about && aboutOpen ? (
                        <p id={aboutId} className="text-second bg-bg rounded-lg px-2.5 py-2 text-xs leading-4">
                            {chart.about}
                        </p>
                    ) : null}
                </div>
                {panels.length > 1 ? (
                    <Tabs value={panel.id} onChange={selectPanel} variant="subtle">
                        {panels.map((item) => (
                            <Tab key={item.id} value={item.id}>
                                {item.label}
                            </Tab>
                        ))}
                    </Tabs>
                ) : null}
                <div className="flex flex-col gap-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <ClientCardFigure>
                            {value === undefined
                                ? '–'
                                : view.kind === 'flow'
                                  ? formatMarketDelta(value, locale)
                                  : format(value)}
                        </ClientCardFigure>
                        {zone ? <Badge tone={TONE_BADGES[zone.tone]}>{zone.label()}</Badge> : null}
                        {view.kind === 'spread' ? (
                            <span className="text-second truncate text-xs">{marketSeriesLabel(series)}</span>
                        ) : null}
                    </div>
                    <div className="text-second flex min-h-5 flex-wrap items-center gap-x-2 text-xs">
                        {change ? (
                            <Change up={change.delta >= 0}>
                                {percent
                                    ? t`${formatMarketDelta(change.delta * 100, locale)} pp`
                                    : formatMarketDelta(change.delta, locale)}
                                {change.percent !== null && showPercent
                                    ? ` (${change.percent >= 0 ? '+' : ''}${change.percent.toFixed(2)}%)`
                                    : null}
                            </Change>
                        ) : null}
                        {periodNet !== null ? (
                            <span className="flex items-center gap-1">
                                <Trans>Period net</Trans>
                                <span className={cn('tabular-nums', periodNet >= 0 ? 'text-success' : 'text-fail')}>
                                    {formatMarketDelta(periodNet, locale)}
                                </span>
                            </span>
                        ) : null}
                        {row ? (
                            <span className="truncate">{formatMarketTime(row.time, chart.intraday, locale)}</span>
                        ) : null}
                    </div>
                </div>
                {view.kind === 'share' && value !== undefined ? (
                    <div className="flex flex-col gap-1.5">
                        <div className="bg-highlight/15 flex h-1.5 overflow-hidden rounded-full">
                            <span className="bg-highlight h-full" style={{ width: `${Math.min(100, value * 100)}%` }} />
                        </div>
                        <div className="text-second flex justify-between text-xs">
                            <span>
                                {marketSeriesLabel(view.series)} {formatMarketPercent(value, locale)}
                            </span>
                            {view.rest && rest !== undefined ? (
                                <span>
                                    {marketSeriesLabel(view.rest)} {formatMarketPercent(rest, locale)}
                                </span>
                            ) : null}
                        </div>
                    </div>
                ) : null}
                <div className="h-48 w-full">
                    <Suspense fallback={<div className="bg-bg size-full animate-pulse rounded-lg" />}>
                        <LazyMarketChartPlot
                            rows={rows}
                            panel={panel}
                            highlighted={view.kind === 'spread' ? highlighted : null}
                            onHover={setHoverIndex}
                        />
                    </Suspense>
                </div>
                {legend.length > 0 ? (
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                        {legend.map((item) => {
                            const content = (
                                <>
                                    <Swatch color={item.color} dashed={item.dashed} />
                                    <span className="text-second truncate">{marketSeriesLabel(item.series)}</span>
                                    <span className="text-main tabular-nums">{item.value}</span>
                                </>
                            );
                            if (view.kind !== 'spread') {
                                return (
                                    <span key={item.series} className="flex min-w-0 items-center gap-1.5">
                                        {content}
                                    </span>
                                );
                            }
                            const active = item.series === series;
                            return (
                                <ClickableButton
                                    key={item.series}
                                    aria-pressed={active}
                                    className={cn(
                                        'flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-0.5',
                                        active ? 'bg-bg' : 'opacity-70 hover:opacity-100',
                                    )}
                                    onClick={() => setHighlighted(item.series)}
                                >
                                    {content}
                                </ClickableButton>
                            );
                        })}
                    </div>
                ) : null}
            </div>
        </CardSurface>
    );
});
