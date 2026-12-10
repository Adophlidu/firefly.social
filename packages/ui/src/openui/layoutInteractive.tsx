'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CornerDownRightIcon } from '@dimensiondev/icons/CornerDownRightIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useContext, useState } from 'react';
import { z } from 'zod/v4';

import { OpenUiFollowupContext } from '#/openui/followupContext.js';
import { defineComponent, useIsStreaming } from '#/openui/reactLang.js';
import { Tab, Tabs } from '#/Tabs.js';

/**
 * Nodes the reader acts on: Tabs and Collapsible fold content away, ActionChips
 * asks the next question, Sources lists where the answer came from. The
 * containers are registered in `library.tsx`, which owns the children unions;
 * the drawing lives here. Same rules: positional arguments, append props at
 * the end, and every value is checked again because it can arrive half-streamed.
 */

export const MAX_TABS = 4;
export const MAX_ACTION_CHIPS = 4;
export const MAX_ACTION_CHIP_LENGTH = 60;
export const MAX_SOURCES = 8;

interface ElementLike {
    readonly type?: unknown;
    readonly typeName?: unknown;
    readonly props?: unknown;
}

/** The TabItem nodes of a Tabs, as label and children, skipping anything else a program put there. */
export function tabItemsOf(children: unknown): Array<{ label: string; children: unknown }> {
    if (!Array.isArray(children)) return [];
    return children
        .flatMap((child: ElementLike | null) => {
            if (child?.type !== 'element' || child.typeName !== 'TabItem') return [];
            const props = (child.props ?? {}) as { label?: unknown; children?: unknown };
            const label = typeof props.label === 'string' ? props.label.trim() : '';
            return label ? [{ label, children: props.children }] : [];
        })
        .slice(0, MAX_TABS);
}

export function OpenUiTabs({
    items,
    renderPanel,
}: {
    items: ReadonlyArray<{ label: string; children: unknown }>;
    renderPanel: (children: unknown) => ReactNode;
}) {
    const [selected, setSelected] = useState('0');
    if (!items.length) return null;
    // A tab can vanish while the program streams; fall back to the first.
    const active = Number(selected) < items.length ? selected : '0';

    return (
        <div className="flex w-full min-w-0 flex-col gap-3">
            <Tabs value={active} onChange={setSelected} variant="subtle">
                {items.map((item, index) => (
                    <Tab key={index} value={String(index)} component="button" type="button">
                        {item.label}
                    </Tab>
                ))}
            </Tabs>
            {/* Every panel stays mounted so a tab keeps its state, and its cards their data, across switches. */}
            {items.map((item, index) => (
                <div
                    key={index}
                    role="tabpanel"
                    aria-label={item.label}
                    hidden={String(index) !== active}
                    // `flex` would override the `hidden` attribute's display: none.
                    className={cn('w-full min-w-0 flex-col gap-2', String(index) === active ? 'flex' : 'hidden')}
                >
                    {renderPanel(item.children)}
                </div>
            ))}
        </div>
    );
}

export function OpenUiCollapsible({ title, open, children }: { title: string; open: boolean; children: ReactNode }) {
    return (
        <details open={open} className="border-line group w-full min-w-0 rounded-xl border">
            <summary className="text-main flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium leading-5 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 break-words">{title}</span>
                <ChevronDownIcon
                    width={16}
                    height={16}
                    className="text-second shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden
                />
            </summary>
            <div className="flex min-w-0 flex-col gap-2 px-3 pb-3">{children}</div>
        </details>
    );
}

/** Trimmed, unique, short labels, at most four: what the model wrote, minus what would not fit a chip. */
export function actionChipLabels(items: unknown): string[] {
    if (!Array.isArray(items)) return [];
    const labels = items
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter((label) => label.length > 0 && label.length <= MAX_ACTION_CHIP_LENGTH);
    return [...new Set(labels)].slice(0, MAX_ACTION_CHIPS);
}

export const ActionChips = defineComponent({
    name: 'ActionChips',
    description:
        'Up to 4 short follow-up questions the user can tap to send as their next message, such as "Compare with SOL" or "Show 30-day chart". Write each in the user\'s voice and language, under 60 characters. Put it at the end of a block, once per reply. Use Link instead to open a page.',
    props: z.object({
        items: z.array(z.string()),
    }),
    component: ({ props }) => <OpenUiActionChips items={props.items} />,
});

function OpenUiActionChips({ items }: { items: unknown }) {
    const { t } = useLingui();
    const send = useContext(OpenUiFollowupContext);
    const streaming = useIsStreaming();
    const labels = actionChipLabels(items);
    // An older reply, a shared thread or the catalog has nowhere to send a message.
    if (!send || !labels.length) return null;

    return (
        <div role="group" aria-label={t`Suggested follow-ups`} className="flex w-full min-w-0 flex-wrap gap-2">
            {labels.map((label) => (
                <button
                    key={label}
                    type="button"
                    disabled={streaming}
                    onClick={() => send(label)}
                    title={label}
                    className="border-line text-main hover:bg-bg inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm leading-5 transition disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <CornerDownRightIcon width={14} height={14} className="text-second shrink-0" aria-hidden />
                    <span className="min-w-0 truncate">{label}</span>
                </button>
            ))}
        </div>
    );
}

/** The URL and hostname a Source links to, or undefined for anything but an absolute https URL. */
export function sourceTarget(url: unknown): { href: string; hostname: string } | undefined {
    if (typeof url !== 'string') return undefined;
    try {
        const parsed = new URL(url.trim());
        if (parsed.protocol !== 'https:' || !parsed.hostname) return undefined;
        return { href: parsed.href, hostname: parsed.hostname.replace(/^www\./i, '') };
    } catch {
        return undefined;
    }
}

export const Source = defineComponent({
    name: 'Source',
    description:
        'One source in Sources: a short title, such as the article headline or the outlet name, and its https URL copied from a tool result. The link shows its real hostname.',
    props: z.object({
        title: z.string(),
        url: z.string(),
    }),
    component: ({ props }) => <OpenUiSource title={props.title} url={props.url} />,
});

function OpenUiSource({ title, url }: { title: unknown; url: unknown }) {
    const target = sourceTarget(url);
    if (!target) return null;
    const label = typeof title === 'string' && title.trim() ? title.trim() : target.hostname;

    return (
        <li className="min-w-0 max-w-full">
            <a
                href={target.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                title={`${label} · ${target.href}`}
                className="bg-bg hover:bg-line inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 transition"
            >
                {/* No favicon: fetching one would call a third party with a model-written hostname on render. */}
                <GlobeIcon width={12} height={12} className="text-second shrink-0" aria-hidden />
                <span className="text-main min-w-0 truncate font-medium">{label}</span>
                {label !== target.hostname ? (
                    <span className="text-second shrink-0 truncate">{target.hostname}</span>
                ) : null}
            </a>
        </li>
    );
}

export const Sources = defineComponent({
    name: 'Sources',
    description:
        'The sources an answer is built from, as a row of links under it: news, research, posts or Takes it summarises. Up to 8 Source items, each a URL from a tool result, never one you made up. Put it last in the block.',
    props: z.object({
        items: z.array(Source.ref),
    }),
    component: ({ props, renderNode }) => (
        <OpenUiSources>{renderNode(Array.isArray(props.items) ? props.items.slice(0, MAX_SOURCES) : [])}</OpenUiSources>
    ),
});

function OpenUiSources({ children }: { children: ReactNode }) {
    const { t } = useLingui();
    return (
        <ul aria-label={t`Sources`} className="m-0 flex w-full min-w-0 list-none flex-wrap gap-1.5 p-0">
            {children}
        </ul>
    );
}
