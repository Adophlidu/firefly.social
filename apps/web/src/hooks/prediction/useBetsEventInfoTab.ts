import { parseAsStringEnum, useQueryState } from 'nuqs';

export enum BetsEventInfoTab {
    // The URL value stays `comments` so old links keep opening the tab.
    Takes = 'comments',
    TopHolders = 'top-holders',
    Trades = 'trades',
    Info = 'info',
    Resolution = 'resolution',
}

export function useBetsEventInfoTab(showResolution = false, showTakes = true) {
    // Default to the Takes tab on events that have it (FIFA), else Top Holders.
    // Only applies when the URL has no `infoTab` — an explicit selection always wins.
    const defaultTab = showTakes ? BetsEventInfoTab.Takes : BetsEventInfoTab.TopHolders;
    const [tab, setTab] = useQueryState<BetsEventInfoTab>(
        'infoTab',
        parseAsStringEnum([
            BetsEventInfoTab.Takes,
            BetsEventInfoTab.TopHolders,
            BetsEventInfoTab.Trades,
            BetsEventInfoTab.Info,
            BetsEventInfoTab.Resolution,
        ]).withDefault(defaultTab),
    );

    // Resolve unsupported tabs to a safe default so a direct URL (e.g. ?infoTab=comments
    // on a non-FIFA event, or ?infoTab=resolution when hidden) never renders a hidden tab.
    let resolved = tab;
    if (!showResolution && tab === BetsEventInfoTab.Resolution) resolved = BetsEventInfoTab.Info;
    if (!showTakes && tab === BetsEventInfoTab.Takes) resolved = BetsEventInfoTab.TopHolders;

    return [resolved, setTab] as const;
}
