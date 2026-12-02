'use client';

import { IS_DEVELOPMENT } from '@dimensiondev/constants/runtime';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useEffect } from 'react';
import { z } from 'zod/v4';

import { actionButtonClassName } from '#/actionButtonClassName.js';
import { parseFireflyLinkUrl, resolveFireflyLinkHref } from '#/fireflyLinkData.js';
import { defineComponent, useIsStreaming } from '#/openui/reactLang.js';
import { lookup, TONE, toneClass } from '#/openui/tone.js';

/**
 * Layout nodes beyond the ChatKit set: Divider, Link, Timeline and Gauge.
 * Same rules as `library.tsx`: arguments are positional, so append props at
 * the end, and read every enum through a lookup with a default.
 */

export const Divider = defineComponent({
    name: 'Divider',
    description: 'A thin horizontal rule between two groups of nodes, such as the numbers and the details of a Card.',
    props: z.object({}),
    component: () => <hr className="border-main/10 m-0 w-full border-t" />,
});

/**
 * The page a Link opens, or undefined. Only firefly.social pages the chat
 * already recognises as link chips pass: a model-written link to any other
 * host would be a one-click exfiltration path, so it renders as plain text.
 */
export function openUiLinkHref(href: string): string | undefined {
    const target = parseFireflyLinkUrl(href);
    return target ? resolveFireflyLinkHref(target, SITE_URL_OFFICIAL) : undefined;
}

const LINK_VARIANT = z.enum(['link', 'primary', 'secondary']);

export const Link = defineComponent({
    name: 'Link',
    description:
        'Opens a firefly.social page: a token, profile, post, wallet, prediction market, perps market or search. `href` is a full https://firefly.social URL built from ids in a tool result. `link` is inline text; `primary` is the one main action of a block; `secondary` is any other action. Put several in a Row. Links to other sites are not followed.',
    props: z.object({
        label: z.string(),
        href: z.string(),
        variant: LINK_VARIANT.optional(),
    }),
    component: ({ props }) => <OpenUiLink label={props.label} href={props.href} variant={props.variant} />,
});

function OpenUiLink({ label, href: rawHref, variant: rawVariant }: { label: string; href: string; variant?: string }) {
    const streaming = useIsStreaming();
    const href = openUiLinkHref(rawHref);
    const variant = rawVariant === 'primary' || rawVariant === 'secondary' ? rawVariant : 'link';
    const dropped = !href && variant !== 'link';

    useEffect(() => {
        // A whole action row can vanish without a trace: say why in development, once the href has settled.
        if (IS_DEVELOPMENT && dropped && !streaming) {
            console.warn('[OpenUI] Link dropped: not a recognised firefly.social page', rawHref);
        }
    }, [dropped, streaming, rawHref]);

    if (!href) {
        // A button that goes nowhere is worse than none; inline text keeps its words.
        return variant === 'link' ? <span className="text-main">{label}</span> : null;
    }
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={label}
            className={
                variant === 'link'
                    ? 'text-link w-fit max-w-full truncate font-medium hover:underline'
                    : actionButtonClassName({ variant, size: 'md', className: 'min-w-0 max-w-full truncate' })
            }
        >
            {label}
        </a>
    );
}

const STEP_DOT: Record<string, string> = {
    done: 'bg-success border-success',
    current: 'bg-lightBg border-main border-2',
    upcoming: 'bg-lightBg border-main/20 border-2',
};

export const TimelineItem = defineComponent({
    name: 'TimelineItem',
    description:
        'One step or event of a Timeline: a short title, then an optional time label ("Mar 2024", "Step 2"), a caption line and a state. `done` is past or finished, `current` is now or the step the user is on, `upcoming` is not reached yet.',
    props: z.object({
        title: z.string(),
        time: z.string().optional(),
        caption: z.string().optional(),
        state: z.enum(['done', 'current', 'upcoming']).optional(),
    }),
    component: ({ props }) => {
        const state = props.state === 'done' || props.state === 'current' ? props.state : 'upcoming';
        return (
            <li
                className="group relative flex min-w-0 gap-3 pb-4 last:pb-0"
                aria-current={state === 'current' ? 'step' : undefined}
            >
                {/* The rail runs from this dot to the next; the last item has none. */}
                <span className="bg-main/10 absolute bottom-0 left-[5px] top-4 w-0.5 group-last:hidden" />
                <span
                    className={cn(
                        'relative mt-1.5 size-3 shrink-0 rounded-full border',
                        lookup(STEP_DOT, state, 'upcoming'),
                    )}
                >
                    {/* The dot's colour is not read out: its state is. */}
                    <span className="sr-only">
                        {state === 'done' ? (
                            <Trans>Completed</Trans>
                        ) : state === 'current' ? (
                            <Trans>Current</Trans>
                        ) : (
                            <Trans>Upcoming</Trans>
                        )}
                    </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                    {props.time ? <span className="text-second text-xs leading-5">{props.time}</span> : null}
                    <span
                        className={cn(
                            'break-words text-sm leading-5',
                            state === 'upcoming' ? 'text-second' : 'text-main',
                            state === 'current' ? 'font-semibold' : 'font-medium',
                        )}
                    >
                        {props.title}
                    </span>
                    {props.caption ? (
                        <span className="text-second break-words text-sm leading-5">{props.caption}</span>
                    ) : null}
                </span>
            </li>
        );
    },
});

export const Timeline = defineComponent({
    name: 'Timeline',
    description:
        'A vertical list of steps or dated events, in order: how to do something, a project history, an unlock schedule. Use 3 to 8 items.',
    props: z.object({
        items: z.array(TimelineItem.ref),
    }),
    component: ({ props, renderNode }) => (
        <ol className="m-0 flex w-full min-w-0 list-none flex-col p-0">{renderNode(props.items)}</ol>
    ),
});

interface GaugeZone {
    to: number;
    label: string;
    color?: string;
}

const RADIUS = 80;
const STROKE = 12;
const CX = RADIUS + STROKE;
const CY = RADIUS + STROKE;

function clamp(value: unknown): number {
    const n = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

/** A point on the half circle: 0 at the left end, 100 at the right. */
function point(value: number): [number, number] {
    const angle = Math.PI * (1 - value / 100);
    return [CX + RADIUS * Math.cos(angle), CY - RADIUS * Math.sin(angle)];
}

function arc(from: number, to: number): string {
    const [x1, y1] = point(from);
    const [x2, y2] = point(to);
    return `M ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 0 1 ${x2} ${y2}`;
}

/** Zones sorted, clamped and gapless: each starts where the previous ended. */
function normalizeZones(zones: readonly GaugeZone[] | undefined): Array<GaugeZone & { from: number }> {
    if (!zones?.length) return [];
    const sorted = zones
        .filter((zone) => typeof zone?.label === 'string' && Number.isFinite(Number(zone.to)))
        .map((zone) => ({ ...zone, to: clamp(zone.to) }))
        .sort((a, b) => a.to - b.to);
    let from = 0;
    return sorted.flatMap((zone) => {
        if (zone.to <= from) return [];
        const result = { ...zone, from };
        from = zone.to;
        return [result];
    });
}

export const Gauge = defineComponent({
    name: 'Gauge',
    description:
        'One reading on a 0 to 100 scale drawn as a half dial: an index, a score, a utilisation. `label` names the reading. `zones` split the dial into named bands, each ending at `to`, in order, such as {to: 25, label: "Extreme fear", color: "danger"}; the band the value falls in is printed under it. Copy the value from a tool result.',
    props: z.object({
        value: z.number(),
        label: z.string().optional(),
        zones: z
            .array(
                z.object({
                    to: z.number(),
                    label: z.string(),
                    color: TONE.optional(),
                }),
            )
            .optional(),
    }),
    component: ({ props }) => {
        const value = clamp(props.value);
        const zones = normalizeZones(props.zones);
        const active = zones.find((zone) => value <= zone.to) ?? zones.at(-1);
        const [mx, my] = point(value);

        return (
            <div className="flex w-full min-w-0 flex-col items-center">
                {/* The number sits in the dial's own box, so it shrinks with the arc in a narrow column. */}
                <div className="relative w-full max-w-[220px] [container-type:inline-size]">
                    <svg
                        viewBox={`0 0 ${CX * 2} ${CY + STROKE / 2}`}
                        className="block w-full"
                        role="img"
                        aria-label={[props.label, String(Math.round(value)), active?.label].filter(Boolean).join(', ')}
                    >
                        <path d={arc(0, 100)} fill="none" stroke="rgb(var(--color-main) / 0.08)" strokeWidth={STROKE} />
                        {zones.length ? (
                            zones.map((zone) => (
                                <path
                                    key={`${zone.from}-${zone.to}`}
                                    d={arc(zone.from, zone.to)}
                                    fill="none"
                                    stroke={toneClass(zone.color, 'stroke')}
                                    strokeOpacity={zone === active ? 1 : 0.3}
                                    strokeWidth={STROKE}
                                />
                            ))
                        ) : value > 0 ? (
                            <path d={arc(0, value)} fill="none" stroke="rgb(var(--color-main))" strokeWidth={STROKE} />
                        ) : null}
                        <circle
                            cx={mx}
                            cy={my}
                            r={STROKE / 2 + 3}
                            fill="rgb(var(--color-main))"
                            stroke="var(--color-light-bg)"
                            strokeWidth={3}
                        />
                    </svg>
                    <div
                        className="text-main absolute inset-x-0 bottom-0 text-center text-[clamp(1rem,15cqw,2rem)] font-semibold tabular-nums leading-none"
                        aria-hidden
                    >
                        {Math.round(value)}
                    </div>
                </div>
                {active ? (
                    <div className={cn('text-sm font-semibold leading-5', toneClass(active.color, 'label'))}>
                        {active.label}
                    </div>
                ) : null}
                {props.label ? <div className="text-second mt-1 text-xs leading-5">{props.label}</div> : null}
            </div>
        );
    },
});
