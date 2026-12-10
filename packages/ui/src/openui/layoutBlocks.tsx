'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { z } from 'zod/v4';

import { defineComponent } from '#/openui/reactLang.js';
import { TONE, toneClass } from '#/openui/tone.js';

/**
 * Layout nodes for answers a Firefly card is the wrong shape for: List,
 * Callout, Table, Stack and Range. They are filled with strings and numbers
 * the model already has, never count toward the card budget, and follow the
 * rules of `library.tsx`: arguments are positional, so append props at the
 * end; every enum is read through `tone.ts` with a default; text is plain.
 *
 * A program arrives half-streamed and the parser passes a skipped optional
 * argument as `null`, so every value is checked again here before it is drawn.
 */

const MAX_LIST_ITEMS = 8;
const MAX_TABLE_COLUMNS = 6;
const MAX_TABLE_ROWS = 8;
const MAX_STACK_SEGMENTS = 6;

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

export const ListItem = defineComponent({
    name: 'ListItem',
    description:
        'One point of a List: a short sentence of plain text. `tone` colours the marker: success for a reason in favour, danger for a risk, warning for a caveat, neutral for a plain requirement.',
    props: z.object({
        text: z.string(),
        tone: TONE.optional(),
    }),
    component: ({ props }) => (
        <li className="flex min-w-0 items-start gap-2 text-sm leading-5">
            {/* The marker sits on the first line of text, whatever it wraps to. */}
            <span className="flex h-5 shrink-0 items-center" aria-hidden>
                <span className={cn('size-1.5 rounded-full', toneClass(props.tone, 'solid'))} />
            </span>
            <span className="text-main min-w-0 break-words">{props.text}</span>
        </li>
    ),
});

export const List = defineComponent({
    name: 'List',
    description:
        'A bulleted list of 3 to 8 ListItem points inside a block or a Card: the reasons for a verdict, the risks of a trade, the requirements to qualify. Use it for related points that are all one kind of thing. Use Timeline instead for ordered steps or dated events, and KeyValue for labelled facts. For pros and cons, put two Lists in a Col each inside a Row. Do not use List for unrelated mixed information or single facts.',
    props: z.object({
        items: z.array(ListItem.ref),
    }),
    component: ({ props, renderNode }) => (
        <ul className="m-0 flex w-full min-w-0 list-none flex-col gap-1.5 p-0">
            {renderNode(Array.isArray(props.items) ? props.items.slice(0, MAX_LIST_ITEMS) : [])}
        </ul>
    ),
});

export const Callout = defineComponent({
    name: 'Callout',
    description:
        'One or two sentences of plain text on a tinted surface, for the thing the reader must see before acting: an unverified contract, high slippage, stale data, a market that resolves soon. `title` is an optional short lead. `tone`: warning needs care, danger is a risk of loss, success is good news, neutral is a plain note. Use it for one important warning or note. Use Badge instead for a one-to-three-word verdict; use at most one Callout per block. Do not use Callout for every paragraph or for general information.',
    props: z.object({
        body: z.string(),
        title: z.string().optional(),
        tone: TONE.optional(),
    }),
    component: ({ props }) =>
        typeof props.body === 'string' && props.body.trim() ? (
            <div
                role="note"
                className={cn(
                    'flex w-full min-w-0 flex-col gap-0.5 rounded-xl px-3 py-2.5',
                    toneClass(props.tone, 'soft'),
                )}
            >
                {typeof props.title === 'string' && props.title.trim() ? (
                    <span className="break-words text-sm font-semibold leading-5">{props.title}</span>
                ) : null}
                <span className="text-main break-words text-sm leading-5">{props.body}</span>
            </div>
        ) : null,
});

interface TableCell {
    value: string;
    color?: string;
    status?: string;
}

const STATUS_TONE: Record<string, string> = { yes: 'success', no: 'danger', partial: 'warning' };

/** A ✓, ✗ or partial mark before a cell's text; its meaning is read out, not its shape. */
function StatusMark({ status }: { status: string | undefined }) {
    const tone = status === undefined ? undefined : STATUS_TONE[status];
    if (!tone) return null;
    return (
        <span className={cn('inline-flex shrink-0 items-center', toneClass(tone, 'text'))}>
            {status === 'yes' ? (
                <CheckIcon width={16} height={16} aria-hidden />
            ) : status === 'no' ? (
                <CloseIcon width={16} height={16} aria-hidden />
            ) : (
                <span className="bg-warn h-0.5 w-2.5 rounded-full" aria-hidden />
            )}
            <span className="sr-only">
                {status === 'yes' ? <Trans>Yes</Trans> : status === 'no' ? <Trans>No</Trans> : <Trans>Partly</Trans>}
            </span>
        </span>
    );
}

/**
 * The rows that fit the header: a row with another number of cells, or a cell
 * that is not plain text (a nested node, a half-streamed object), is dropped.
 */
function openUiTableRows(rows: unknown, columnCount: number): TableCell[][] {
    if (!Array.isArray(rows)) return [];
    const valid: TableCell[][] = [];
    for (const row of rows) {
        const cells = (row as { cells?: unknown } | null)?.cells;
        if (!Array.isArray(cells) || cells.length !== columnCount) continue;
        if (!cells.every((cell) => typeof (cell as { value?: unknown } | null)?.value === 'string')) continue;
        valid.push(cells as TableCell[]);
        if (valid.length === MAX_TABLE_ROWS) break;
    }
    return valid;
}

export const Table = defineComponent({
    name: 'Table',
    description:
        'A table comparing 3 or more tokens, wallets or outcomes on the same 2 to 6 columns, such as {cells: [{value: "ETH"}, {value: "$3,120"}, {value: "+2.1%", color: "success"}]} per row, 2 to 8 rows. Use it for comparing multiple items (3+ rows) across the same attributes (2+ columns). Every cell is a plain string copied from a tool result; `color` tints it: success is good, danger is bad, warning needs care. For a feature comparison, the `status` of a cell puts a mark before its text: yes is ✓, no is ✗, partial is a dash; the value can then be "" or a short qualifier. `highlight` is the header of the recommended column, which is tinted. Each row has exactly one cell per column, or it is dropped. Cells never hold other nodes. Use a Row of two Cards to compare two things, KeyValue for the details of one thing, DataChart for a series over time, and EntityList for a list of entities the reader can open. Do not use Table for lists with one column or comparisons with only two rows.',
    props: z.object({
        columns: z.array(z.string()),
        rows: z.array(
            z.object({
                cells: z.array(
                    z.object({
                        value: z.string(),
                        color: TONE.optional(),
                        status: z.enum(['yes', 'no', 'partial']).optional(),
                    }),
                ),
            }),
        ),
        highlight: z.string().optional(),
    }),
    component: ({ props }) => {
        const columns = Array.isArray(props.columns)
            ? props.columns.filter((column): column is string => typeof column === 'string')
            : [];
        if (columns.length < 2 || columns.length > MAX_TABLE_COLUMNS) return null;
        const rows = openUiTableRows(props.rows, columns.length);
        if (!rows.length) return null;
        const highlighted = typeof props.highlight === 'string' ? columns.indexOf(props.highlight) : -1;
        const tint = (index: number) => (index === highlighted ? 'bg-bg' : '');

        return (
            // A table wider than the reply scrolls on its own instead of widening the block.
            <div className="w-full min-w-0 overflow-x-auto">
                <table className="w-full border-collapse text-sm leading-5">
                    <thead>
                        <tr className="border-main/10 border-b">
                            {columns.map((column, index) => (
                                <th
                                    key={index}
                                    scope="col"
                                    className={cn(
                                        'whitespace-nowrap px-2 pb-2 text-xs leading-4 first:pl-0 last:pr-0',
                                        index === 0 ? 'text-start' : 'text-end',
                                        // Every header drops together, so the tinted one keeps the baseline.
                                        highlighted >= 0 ? 'pt-2' : '',
                                        index === highlighted
                                            ? 'text-main rounded-t-lg font-semibold first:pl-2 last:pr-2'
                                            : 'text-second font-medium',
                                        tint(index),
                                    )}
                                >
                                    {column}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((cells, rowIndex) => (
                            <tr key={rowIndex} className="border-main/10 border-b last:border-b-0">
                                {cells.map((cell, index) => (
                                    <td
                                        key={index}
                                        className={cn(
                                            'px-2 py-2 align-top first:pl-0 last:pr-0',
                                            index === 0
                                                ? 'text-start font-medium [overflow-wrap:anywhere]'
                                                : 'whitespace-nowrap text-end tabular-nums',
                                            toneClass(cell.color, 'text'),
                                            index === highlighted ? 'first:pl-2 last:pr-2' : '',
                                            tint(index),
                                        )}
                                    >
                                        {cell.status ? (
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1.5',
                                                    index === 0 ? '' : 'flex-row-reverse',
                                                )}
                                            >
                                                <StatusMark status={cell.status} />
                                                {cell.value}
                                            </span>
                                        ) : (
                                            cell.value
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    },
});

/** Segments without a tone step down one colour, so neighbours stay apart. */
const STACK_RAMP = ['bg-main', 'bg-main/60', 'bg-main/35', 'bg-main/20', 'bg-second', 'bg-second/50'];

interface StackSegment {
    label: string;
    value: number;
    color?: string;
}

/** The segments a Stack can draw, or none when fewer than two are valid or they sum to 0. */
function openUiStackSegments(items: unknown): StackSegment[] {
    if (!Array.isArray(items)) return [];
    const segments = items
        .filter((item): item is StackSegment => {
            const segment = item as Partial<StackSegment> | null;
            return typeof segment?.label === 'string' && isFiniteNumber(segment.value) && segment.value >= 0;
        })
        .slice(0, MAX_STACK_SEGMENTS);
    const sum = segments.reduce((total, segment) => total + segment.value, 0);
    return segments.length >= 2 && sum > 0 ? segments : [];
}

function stackColor(segment: StackSegment, index: number): string {
    return TONE.safeParse(segment.color).success
        ? toneClass(segment.color, 'solid')
        : STACK_RAMP[index % STACK_RAMP.length];
}

export const Stack = defineComponent({
    name: 'Stack',
    description:
        'One bar split into 2 to 6 parts of a whole, with a legend: a supply split, portfolio weights, the odds of several outcomes that have no PredictionEvent. Use it when showing parts of a whole that add up to 100%. Each item is {label, value, color?}; `value` is a non-negative quantity copied from a tool result, and the bar shows its share of the sum. Use Progress instead for a single share, and PredictionEvent for a prediction market it can identify. Do not use Stack for unrelated values that are not parts of one total.',
    props: z.object({
        items: z.array(
            z.object({
                label: z.string(),
                value: z.number(),
                color: TONE.optional(),
            }),
        ),
    }),
    component: ({ props }) => {
        const segments = openUiStackSegments(props.items);
        if (!segments.length) return null;
        const sum = segments.reduce((total, segment) => total + segment.value, 0);

        return (
            <div className="flex w-full min-w-0 flex-col gap-2">
                {/* The legend below carries every number; the bar only draws them. */}
                <div className="bg-bg flex h-2 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden>
                    {segments.map((segment, index) =>
                        segment.value > 0 ? (
                            <div
                                key={index}
                                className={cn('h-full', stackColor(segment, index))}
                                style={{ width: `${(segment.value * 100) / sum}%` }}
                            />
                        ) : null,
                    )}
                </div>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {segments.map((segment, index) => (
                        <li key={index} className="flex min-w-0 items-baseline justify-between gap-3 text-sm leading-5">
                            <span className="flex min-w-0 items-center gap-2">
                                <span
                                    className={cn('size-2 shrink-0 rounded-full', stackColor(segment, index))}
                                    aria-hidden
                                />
                                <span className="text-main min-w-0 break-words">{segment.label}</span>
                            </span>
                            <span className="text-main shrink-0 font-semibold tabular-nums">
                                {String(segment.value)}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        );
    },
});

/** The unit reads as a suffix: "12 gwei", and a lone symbol sits flush: "45%". */
function withUnit(value: number, unit: unknown): string {
    if (typeof unit !== 'string' || !unit.trim()) return String(value);
    const trimmed = unit.trim();
    return /^[^\p{L}\p{N}]$/u.test(trimmed) ? `${value}${trimmed}` : `${value} ${trimmed}`;
}

/**
 * Where `value` sits between `min` and `max`, as a percentage clamped to the
 * track; undefined when it cannot be drawn.
 */
function openUiRangePosition(min: unknown, max: unknown, value: unknown): number | undefined {
    if (!isFiniteNumber(min) || !isFiniteNumber(max) || !isFiniteNumber(value) || min >= max) return undefined;
    return Math.max(0, Math.min(100, ((value - min) * 100) / (max - min)));
}

export const Range = defineComponent({
    name: 'Range',
    description:
        'A marker showing where one value sits between a low and a high end: a 24h low and high around the price, a liquidation price against the mark price. Use it when the position between two bounds matters. `min`, `max` and `value` are numbers copied from a tool result; `label` names the reading and `unit` is a suffix such as "USD" or "%". Use it instead of three Stats when the position matters; use Progress for a share of 100 and Gauge for a 0 to 100 score. Do not use Range for a single value without meaningful bounds.',
    props: z.object({
        min: z.number(),
        max: z.number(),
        value: z.number(),
        label: z.string().optional(),
        unit: z.string().optional(),
    }),
    component: ({ props }) => {
        const position = openUiRangePosition(props.min, props.max, props.value);
        if (position === undefined) return null;

        return (
            <div className="flex w-full min-w-0 flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm leading-5">
                    <span className="text-main min-w-0 truncate">{props.label}</span>
                    <span className="text-main shrink-0 font-semibold tabular-nums">
                        {withUnit(props.value, props.unit)}
                    </span>
                </div>
                <div className="bg-bg relative h-1.5 w-full rounded-full" aria-hidden>
                    <span
                        className="bg-main border-lightBg absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                        style={{ left: `${position}%` }}
                    />
                </div>
                <div className="text-second flex items-baseline justify-between gap-3 text-xs tabular-nums leading-4">
                    <span>{withUnit(props.min, props.unit)}</span>
                    <span>{withUnit(props.max, props.unit)}</span>
                </div>
            </div>
        );
    },
});
