'use client';

import { SnapContextProvider } from '@dimensiondev/ui/post-links/snap/SnapContext';
import { SnapElementRenderer } from '@dimensiondev/ui/post-links/snap/SnapElementRenderer';
import { classNames } from '@dimensiondev/utils/classNames';
import type { SnapAccentColor, SnapUI } from '@dimensiondev/workers-snap';
import { memo, useState } from 'react';

const ACCENTS: SnapAccentColor[] = ['gray', 'blue', 'red', 'amber', 'green', 'teal', 'purple', 'pink'];

/** A representative server UI tree that exercises most Snap element types. */
const SAMPLE_UI: SnapUI = {
    root: 'root',
    elements: {
        root: {
            type: 'stack',
            props: { gap: 'md' },
            children: ['title', 'stats', 'chart', 'progress', 'fields', 'grid', 'sep', 'actions'],
        },
        title: { type: 'text', props: { content: 'Season 5 Leaderboard', size: 'md', weight: 'bold' } },
        stats: {
            type: 'stack',
            props: { direction: 'horizontal', gap: 'sm' },
            children: ['badgeLive', 'badgeRank', 'iconFire'],
        },
        badgeLive: { type: 'badge', props: { label: 'Live', color: 'accent', icon: 'zap' } },
        badgeRank: { type: 'badge', props: { label: 'Rank #12', color: 'blue', variant: 'outline' } },
        iconFire: { type: 'icon', props: { name: 'flame', color: 'accent' } },
        chart: {
            type: 'bar_chart',
            props: {
                bars: [
                    { label: 'Mon', value: 12 },
                    { label: 'Tue', value: 30 },
                    { label: 'Wed', value: 22 },
                    { label: 'Thu', value: 41 },
                ],
                color: 'accent',
            },
        },
        progress: { type: 'progress', props: { value: 64, label: 'Weekly goal' } },
        fields: {
            type: 'item_group',
            props: { border: true, separator: true },
            children: ['inputName', 'sliderBoost', 'switchNotify', 'toggleTeam'],
        },
        inputName: {
            type: 'input',
            props: { name: 'display_name', label: 'Display name', placeholder: 'vitalik.eth' },
        },
        sliderBoost: {
            type: 'slider',
            props: { name: 'boost', label: 'Boost', min: 0, max: 10, defaultValue: 4, showValue: true },
        },
        switchNotify: {
            type: 'switch',
            props: { name: 'notify', label: 'Notify me on rank change', defaultChecked: true },
        },
        toggleTeam: {
            type: 'toggle_group',
            props: { name: 'team', label: 'Team', options: ['Red', 'Blue', 'Green'], defaultValue: 'Blue' },
        },
        grid: {
            type: 'cell_grid',
            props: {
                cols: 6,
                rows: 2,
                select: 'multiple',
                name: 'squares',
                gap: 'sm',
                cells: [
                    { row: 0, col: 0, color: 'green' },
                    { row: 0, col: 2, color: 'amber' },
                    { row: 1, col: 4, color: 'teal' },
                ],
            },
        },
        sep: { type: 'separator', props: {} },
        actions: { type: 'stack', props: { direction: 'horizontal', gap: 'sm' }, children: ['btnClaim', 'btnShare'] },
        btnClaim: {
            type: 'button',
            props: { label: 'Claim reward', variant: 'primary', icon: 'gift' },
            on: { press: { action: 'submit', params: { target: 'https://example.com/snap/claim' } } },
        },
        btnShare: {
            type: 'button',
            props: { label: 'Share', variant: 'secondary', icon: 'share' },
            on: { press: { action: 'open_url', params: { target: 'https://firefly.social' } } },
        },
    },
};

export const SnapCardDemo = memo(function SnapCardDemo() {
    const [accent, setAccent] = useState<SnapAccentColor>('purple');
    const [pending, setPending] = useState(false);
    const [lastAction, setLastAction] = useState<string>('none');

    return (
        <div className="w-full max-w-[420px]">
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
                {ACCENTS.map((color) => (
                    <button
                        key={color}
                        type="button"
                        onClick={() => setAccent(color)}
                        className={classNames(
                            'rounded-full px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                            accent === color ? 'text-white' : 'border border-secondaryLine text-second',
                        )}
                        style={accent === color ? { backgroundColor: `var(--snap-palette-${color})` } : undefined}
                    >
                        {color}
                    </button>
                ))}
                <button
                    type="button"
                    onClick={() => setPending((value) => !value)}
                    aria-pressed={pending}
                    className={classNames(
                        'ml-auto rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                        pending ? 'bg-main text-bg' : 'border border-secondaryLine text-second',
                    )}
                >
                    pending
                </button>
            </div>
            <div className="rounded-2xl border border-secondaryLine bg-bg p-4">
                <SnapContextProvider accent={accent} loading={pending} onFieldsChange={() => undefined}>
                    <SnapElementRenderer
                        elementId={SAMPLE_UI.root}
                        ui={SAMPLE_UI}
                        onAction={(action) => setLastAction(action.action)}
                    />
                </SnapContextProvider>
            </div>
            <p className="mt-2 text-xs text-third">
                last action: <span className="text-second">{lastAction}</span> · loading:{' '}
                <span className="text-second">{String(pending)}</span>
            </p>
        </div>
    );
});

export const SnapAccentSwatchDemo = memo(function SnapAccentSwatchDemo() {
    return (
        <div className="flex flex-wrap gap-3">
            {ACCENTS.map((color) => (
                <div key={color} className="flex flex-col items-center gap-1">
                    <span className="size-10 rounded-lg" style={{ backgroundColor: `var(--snap-palette-${color})` }} />
                    <span className="text-xs capitalize text-third">{color}</span>
                </div>
            ))}
        </div>
    );
});
