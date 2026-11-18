/**
 * Parser for `@firefly/data-chart`. The payload carries the numbers, copied by
 * the model from a tool result; re-validate everything, never trust it.
 */

export type DataChartKind = 'bar' | 'line';

export interface DataChartSeries {
    name: string;
    values: number[];
}

export interface DataChartData {
    kind: DataChartKind;
    labels: string[];
    series: DataChartSeries[];
    title?: string;
    unit?: string;
}

const MIN_LABELS = 2;
const MAX_LABELS = 24;
const MAX_LABEL = 24;
const MAX_SERIES = 4;
const MAX_SERIES_NAME = 32;
const MAX_TITLE = 80;
const MAX_UNIT = 8;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, max: number): string | undefined {
    if (typeof value !== 'string') return undefined;
    const text = value.trim();
    if (!text) return undefined;
    return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function toLabels(value: unknown): string[] | null {
    if (!Array.isArray(value) || value.length < MIN_LABELS || value.length > MAX_LABELS) return null;
    const labels = value.map((label) => (typeof label === 'number' ? String(label) : toText(label, MAX_LABEL)));
    return labels.every((label): label is string => label !== undefined) ? labels : null;
}

/** A series is drawn only with one finite number per label: a misaligned one would mislabel every point. */
function toSeries(value: unknown, count: number): DataChartSeries[] {
    if (!Array.isArray(value)) return [];
    const series: DataChartSeries[] = [];
    for (const item of value) {
        if (series.length >= MAX_SERIES) break;
        if (!isPlainObject(item)) continue;
        const name = toText(item.name, MAX_SERIES_NAME);
        const values: unknown = item.values;
        if (!name || !Array.isArray(values) || values.length !== count) continue;
        if (!values.every((n): n is number => typeof n === 'number' && Number.isFinite(n))) continue;
        series.push({ name, values });
    }
    return series;
}

export function parseDataChartPayload(payload: Record<string, unknown>): DataChartData | null {
    const kind = payload.kind === 'bar' || payload.kind === 'line' ? payload.kind : null;
    const labels = toLabels(payload.labels);
    if (!kind || !labels) return null;
    const series = toSeries(payload.series, labels.length);
    if (!series.length) return null;
    return {
        kind,
        labels,
        series,
        title: toText(payload.title, MAX_TITLE),
        unit: toText(payload.unit, MAX_UNIT),
    };
}

/** `$` leads the number; `%` sticks to it; any other unit trails after a space. */
export function formatChartValue(value: number, unit: string | undefined, compact = false): string {
    const number = new Intl.NumberFormat('en-US', {
        notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: compact ? 1 : 2,
    }).format(Math.abs(value));
    const sign = value < 0 ? '-' : '';
    if (!unit) return `${sign}${number}`;
    if (unit === '$') return `${sign}$${number}`;
    if (unit === '%') return `${sign}${number}%`;
    return `${sign}${number} ${unit}`;
}
