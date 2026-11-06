import type { Artifact } from '#/lib/artifacts.js';

/** How many cards the blank-chat strip shows. The Artifacts page is the rest. */
export const RECENT_ARTIFACT_COUNT = 3;

const DAY_MS = 86_400_000;

/**
 * Files the agent produced. Uploads (`chat`, `library`) and any unknown source
 * are the user's own files and stay off the home strip.
 */
export function isAgentGeneratedArtifact(artifact: Pick<Artifact, 'source'>): boolean {
    return artifact.source === 'agent';
}

/** Agent files in the order the library returned them, capped at the strip size. */
export function recentAgentArtifacts(artifacts: readonly Artifact[]): Artifact[] {
    return artifacts.filter(isAgentGeneratedArtifact).slice(0, RECENT_ARTIFACT_COUNT);
}

function startOfDay(time: number): number {
    const date = new Date(time);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

const dayFormatters = new Map<string, Intl.RelativeTimeFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function relativeDayFormatter(locale: string): Intl.RelativeTimeFormat {
    let formatter = dayFormatters.get(locale);
    if (!formatter) {
        formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
        dayFormatters.set(locale, formatter);
    }
    return formatter;
}

function dateFormatter(locale: string, withYear: boolean): Intl.DateTimeFormat {
    const key = `${locale}|${withYear ? 'year' : 'day'}`;
    let formatter = dateFormatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, {
            month: 'short',
            day: 'numeric',
            ...(withYear ? { year: 'numeric' } : {}),
        });
        dateFormatters.set(key, formatter);
    }
    return formatter;
}

/**
 * The card's date line: "Today", "Yesterday", then a calendar date ("Oct 28"),
 * with the year only once it is not this year.
 */
export function formatArtifactCardDate(date: string, options: { locale?: string; now?: number } = {}): string {
    const time = Date.parse(date);
    const now = options.now ?? Date.now();
    if (!Number.isFinite(time) || !Number.isFinite(now)) return '';

    const locale = options.locale ?? 'en';
    const daysAgo = Math.round((startOfDay(now) - startOfDay(time)) / DAY_MS);
    if (daysAgo === 0 || daysAgo === 1) {
        const relative = relativeDayFormatter(locale).format(-daysAgo, 'day');
        return relative.charAt(0).toLocaleUpperCase(locale) + relative.slice(1);
    }
    return dateFormatter(locale, new Date(time).getFullYear() !== new Date(now).getFullYear()).format(time);
}
