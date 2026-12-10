'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { useEffect, useId, useState } from 'react';
import { z } from 'zod/v4';

import { CopyTextButton } from '#/CopyTextButton.js';
import { defineComponent } from '#/openui/reactLang.js';
import { TONE, toneClass } from '#/openui/tone.js';

/**
 * Light data and utility nodes: Sparkline (drawn inside a Stat), BarList,
 * Countdown, Checklist and CopyBlock. Same rules as `library.tsx`: arguments
 * are positional, append props at the end, and check every value again
 * because it can arrive half-streamed.
 */

export const MAX_BAR_LIST_ITEMS = 8;
export const MAX_CHECKLIST_ITEMS = 10;
export const MAX_SPARKLINE_POINTS = 60;
/** Past this many lines a CopyBlock starts folded. */
export const COPY_BLOCK_FOLD_LINES = 12;

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/** The finite points of a sparkline, the last ones when there are too many, or none when fewer than two. */
export function sparklinePoints(points: unknown): number[] {
    if (!Array.isArray(points)) return [];
    const finite = points.filter(isFiniteNumber).slice(-MAX_SPARKLINE_POINTS);
    return finite.length >= 2 ? finite : [];
}

/** Where a series went from its first point to its last. */
export function seriesTrend(points: readonly number[]): 'up' | 'down' | 'neutral' {
    const first = points[0];
    const last = points.at(-1);
    if (first === undefined || last === undefined || first === last) return 'neutral';
    return last > first ? 'up' : 'down';
}

const SPARK_WIDTH = 64;
const SPARK_HEIGHT = 20;

/** A tiny line of a series' shape; its colour comes from the surrounding text colour. */
export function Sparkline({ points, className }: { points: readonly number[]; className?: string }) {
    if (points.length < 2) return null;
    const min = Math.min(...points);
    const span = Math.max(...points) - min || 1;
    const step = SPARK_WIDTH / (points.length - 1);
    const path = points
        .map((point, index) => {
            const x = index * step;
            // One pixel of padding keeps the stroke inside the box.
            const y = 1 + (SPARK_HEIGHT - 2) * (1 - (point - min) / span);
            return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');

    return (
        <svg
            viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
            width={SPARK_WIDTH}
            height={SPARK_HEIGHT}
            className={cn('shrink-0 overflow-visible', className)}
            aria-hidden
        >
            <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </svg>
    );
}

interface BarListItem {
    label: string;
    value: number;
    display?: string;
    color?: string;
}

/** Rows with a label and a non-negative value, at most eight, or none when every value is 0. */
export function barListItems(items: unknown): BarListItem[] {
    if (!Array.isArray(items)) return [];
    const valid = items
        .filter((item): item is BarListItem => {
            const row = item as Partial<BarListItem> | null;
            return (
                typeof row?.label === 'string' && row.label.trim() !== '' && isFiniteNumber(row.value) && row.value >= 0
            );
        })
        .slice(0, MAX_BAR_LIST_ITEMS);
    return valid.some((item) => item.value > 0) ? valid : [];
}

export const BarList = defineComponent({
    name: 'BarList',
    description:
        'A ranked list of up to 8 rows, each a label, a horizontal bar and a figure on the right: top inflows, where the volume is, a fee breakdown, or per-dimension scores from 0 to 100 (security, liquidity, activity) under a Title with the overall verdict. `value` sets the bar length against the largest row; `display` is the formatted figure ("$12.4M", "82/100"), the value itself when left out. `color` tints a bar: success is good, danger is bad, warning needs care. Order rows as they should read, usually largest first. Use Stack instead for parts of one whole.',
    props: z.object({
        items: z.array(
            z.object({
                label: z.string(),
                value: z.number(),
                display: z.string().optional(),
                color: TONE.optional(),
            }),
        ),
    }),
    component: ({ props }) => <OpenUiBarList items={props.items} />,
});

function OpenUiBarList({ items: rawItems }: { items: unknown }) {
    const { i18n } = useLingui();
    const items = barListItems(rawItems);
    if (!items.length) return null;
    const max = Math.max(...items.map((item) => item.value));
    const format = new Intl.NumberFormat(i18n.locale, { maximumFractionDigits: 2 });

    return (
        <ul className="m-0 flex w-full min-w-0 list-none flex-col gap-2 p-0">
            {items.map((item, index) => {
                const figure =
                    typeof item.display === 'string' && item.display ? item.display : format.format(item.value);
                return (
                    <li key={index} className="flex min-w-0 flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-3 text-sm leading-5">
                            <span className="text-main min-w-0 truncate" title={item.label}>
                                {item.label}
                            </span>
                            <span className="text-main shrink-0 font-semibold tabular-nums">{figure}</span>
                        </div>
                        <div className="bg-bg h-1.5 w-full overflow-hidden rounded-full" aria-hidden>
                            <div
                                className={cn('h-full rounded-full', toneClass(item.color, 'solid'))}
                                style={{ width: `${(item.value / max) * 100}%` }}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

/** The instant a Countdown counts to, or undefined for anything `Date` cannot read. */
export function countdownTarget(time: unknown): number | undefined {
    if (typeof time !== 'string' || !time.trim()) return undefined;
    const target = Date.parse(time);
    return Number.isFinite(target) ? target : undefined;
}

/** Whole days, hours, minutes and seconds from `now` to `target`, all 0 once it has passed. */
export function countdownParts(
    target: number,
    now: number,
): { days: number; hours: number; minutes: number; seconds: number } {
    const total = Math.max(0, Math.floor((target - now) / 1000));
    return {
        days: Math.floor(total / 86_400),
        hours: Math.floor((total % 86_400) / 3600),
        minutes: Math.floor((total % 3600) / 60),
        seconds: total % 60,
    };
}

export const Countdown = defineComponent({
    name: 'Countdown',
    description:
        'A live countdown to one moment, so the time left stays right whenever the reply is read: a funding settlement, a subscription renewal, a proposal or claim deadline, a token unlock. `time` is an ISO 8601 timestamp with its offset, such as "2026-12-31T00:00:00Z", copied or computed from a tool result. `label` says what happens then. Once it has passed it says the moment has passed. Use Title instead for a duration that is not tied to a moment.',
    props: z.object({
        time: z.string(),
        label: z.string().optional(),
    }),
    component: ({ props }) => <OpenUiCountdown time={props.time} label={props.label} />,
});

function OpenUiCountdown({ time, label }: { time: unknown; label: unknown }) {
    const { i18n } = useLingui();
    const target = countdownTarget(time);
    // Unknown until mounted: a server-rendered second would not match the client's.
    const [now, setNow] = useState<number>();
    const ended = target !== undefined && now !== undefined && target <= now;

    useEffect(() => {
        if (target === undefined || ended) return;
        setNow(Date.now());
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [target, ended]);

    if (target === undefined) return null;
    const { days, hours, minutes, seconds } = countdownParts(target, now ?? target);
    const date = new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(target);
    const pad = (value: number) => String(value).padStart(2, '0');
    const units = [
        { value: String(days), unit: <Trans>Days</Trans> },
        { value: pad(hours), unit: <Trans>Hours</Trans> },
        { value: pad(minutes), unit: <Trans>Minutes</Trans> },
        { value: pad(seconds), unit: <Trans>Seconds</Trans> },
    ];

    return (
        <div className="flex w-full min-w-0 flex-col gap-1">
            {typeof label === 'string' && label ? (
                <span className="text-second break-words text-sm leading-5">{label}</span>
            ) : null}
            {now === undefined ? null : ended ? (
                <span className="text-main text-lg font-semibold leading-6">
                    <Trans>Ended</Trans>
                </span>
            ) : (
                // Announced once, not on every tick.
                <div className="flex flex-wrap gap-4" role="timer" aria-live="off">
                    {units.map((part, index) => (
                        <div key={index} className="flex flex-col">
                            <span className="text-main text-xl font-semibold tabular-nums leading-7">{part.value}</span>
                            <span className="text-second text-xs leading-4">{part.unit}</span>
                        </div>
                    ))}
                </div>
            )}
            <time dateTime={new Date(target).toISOString()} className="text-second text-xs leading-4">
                {date}
            </time>
        </div>
    );
}

/** Trimmed, non-empty items, at most ten. */
export function checklistItems(items: unknown): string[] {
    if (!Array.isArray(items)) return [];
    return items
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter((item) => item.length > 0)
        .slice(0, MAX_CHECKLIST_ITEMS);
}

export const Checklist = defineComponent({
    name: 'Checklist',
    description:
        'Up to 10 steps or checks the reader ticks off as they go: a security self-check, a setup guide, what to prepare before a trade. Each item is one short sentence of plain text. Ticks stay on this page only. Use List for points that are only read, and Timeline for dated events.',
    props: z.object({
        items: z.array(z.string()),
    }),
    component: ({ props }) => <OpenUiChecklist items={props.items} />,
});

function OpenUiChecklist({ items: rawItems }: { items: unknown }) {
    const id = useId();
    const items = checklistItems(rawItems);
    const [checked, setChecked] = useState<ReadonlySet<number>>(() => new Set());
    if (!items.length) return null;
    const done = items.filter((_, index) => checked.has(index)).length;

    const toggle = (index: number) =>
        setChecked((previous) => {
            const next = new Set(previous);
            if (next.has(index)) next.delete(index);
            else next.add(index);
            return next;
        });

    return (
        <div className="flex w-full min-w-0 flex-col gap-1.5">
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {items.map((item, index) => (
                    <li key={index} className="flex min-w-0 items-start gap-2 text-sm leading-5">
                        <input
                            id={`${id}-${index}`}
                            type="checkbox"
                            checked={checked.has(index)}
                            onChange={() => toggle(index)}
                            className="accent-main mt-0.5 size-4 shrink-0 cursor-pointer"
                        />
                        <label
                            htmlFor={`${id}-${index}`}
                            className={cn(
                                'min-w-0 cursor-pointer break-words',
                                checked.has(index) ? 'text-second line-through' : 'text-main',
                            )}
                        >
                            {item}
                        </label>
                    </li>
                ))}
            </ul>
            <span className="text-second text-xs leading-4">
                <Trans>
                    {done} of {items.length} done
                </Trans>
            </span>
        </div>
    );
}

export const CopyBlock = defineComponent({
    name: 'CopyBlock',
    description:
        'A block of text the reader will paste somewhere, with a copy button: a command, a contract snippet, JSON, a config or an address list. `text` keeps its line breaks and is shown as is, in monospace. `title` names what it is, such as "Install" or "ABI". Long text starts folded. Use KeyValueItem with copy for a single value in a list of facts.',
    props: z.object({
        text: z.string(),
        title: z.string().optional(),
    }),
    component: ({ props }) => <OpenUiCopyBlock text={props.text} title={props.title} />,
});

function OpenUiCopyBlock({ text, title }: { text: unknown; title: unknown }) {
    const [expanded, setExpanded] = useState(false);
    if (typeof text !== 'string' || !text.trim()) return null;
    const long = text.split('\n').length > COPY_BLOCK_FOLD_LINES;
    const folded = long && !expanded;

    return (
        <div className="border-line w-full min-w-0 overflow-hidden rounded-xl border">
            <div className="border-line bg-bg flex items-center justify-between gap-2 border-b px-3 py-1.5">
                <span className="text-second min-w-0 truncate text-xs font-medium leading-5">
                    {typeof title === 'string' ? title : ''}
                </span>
                <CopyTextButton text={text} className="shrink-0" />
            </div>
            <pre
                className={cn(
                    'text-main m-0 overflow-x-auto whitespace-pre px-3 py-2.5 font-mono text-xs leading-5',
                    folded ? 'max-h-60 overflow-y-hidden' : '',
                )}
            >
                {text}
            </pre>
            {long ? (
                <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    aria-expanded={expanded}
                    className="border-line text-second hover:text-main w-full border-t px-3 py-1.5 text-start text-xs font-medium leading-5"
                >
                    {expanded ? <Trans>Show less</Trans> : <Trans>Show more</Trans>}
                </button>
            ) : null}
        </div>
    );
}
