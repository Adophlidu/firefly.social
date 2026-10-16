'use client';

import type { IconVariant } from '@dimensiondev/icons/createIcon';
import { ICON_MANIFEST, type IconManifestEntry } from '@dimensiondev/icons/manifest';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, useMemo, useState } from 'react';

const SIZES = [14, 16, 20, 24, 28] as const;
const SOURCES = ['all', 'figma', 'firefly'] as const;

type Source = (typeof SOURCES)[number];

const CATEGORY_ORDER = [
    'navigation',
    'arrows',
    'actions',
    'status',
    'social',
    'media',
    'files',
    'commerce',
    'time',
    'security',
    'system',
];

function matches(entry: IconManifestEntry, query: string) {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
        entry.name.includes(q) ||
        entry.component.displayName.toLowerCase().includes(q) ||
        entry.keywords.some((keyword) => keyword.includes(q)) ||
        !!entry.figma?.toLowerCase().includes(q)
    );
}

interface IconCardProps {
    entry: IconManifestEntry;
    variant: IconVariant;
    size: number;
    copied: boolean;
    onCopy: (entry: IconManifestEntry) => void;
}

const IconCard = memo(function IconCard({ entry, variant, size, copied, onCopy }: IconCardProps) {
    const Icon = entry.component;
    return (
        <button
            type="button"
            title={`Copy import for ${entry.component.displayName}`}
            onClick={() => onCopy(entry)}
            className="group flex flex-col items-center gap-2 rounded-xl border border-secondaryLine bg-primaryBottom p-3 text-main transition-colors hover:border-fireflyBrand"
        >
            <span className="flex h-12 items-center justify-center">
                <Icon variant={variant} width={size} height={size} />
            </span>
            <span className="w-full truncate text-center font-mono text-[11px]">{entry.name}</span>
            <span
                className={classNames(
                    'rounded px-1.5 py-0.5 text-[10px] leading-none',
                    entry.source === 'figma'
                        ? 'border border-fireflyBrand text-fireflyBrand'
                        : 'border border-secondaryLine text-second',
                )}
            >
                {copied ? 'copied' : entry.source === 'figma' ? 'Figma' : 'Firefly'}
            </span>
        </button>
    );
});

export const IconCatalog = memo(function IconCatalog() {
    const [query, setQuery] = useState('');
    const [variant, setVariant] = useState<IconVariant>('outline');
    const [size, setSize] = useState<number>(24);
    const [source, setSource] = useState<Source>('all');
    const [copied, setCopied] = useState<string | null>(null);

    const groups = useMemo(() => {
        const visible = ICON_MANIFEST.filter(
            (entry) => (source === 'all' || entry.source === source) && matches(entry, query.trim()),
        );
        return CATEGORY_ORDER.map((category) => ({
            category,
            entries: visible.filter((entry) => entry.category === category),
        })).filter((group) => group.entries.length);
    }, [query, source]);

    const total = groups.reduce((sum, group) => sum + group.entries.length, 0);

    const onCopy = (entry: IconManifestEntry) => {
        const name = entry.component.displayName;
        void navigator.clipboard.writeText(`import { ${name} } from '@dimensiondev/icons/${name}';`);
        setCopied(entry.name);
        setTimeout(() => setCopied((current) => (current === entry.name ? null : current)), 1200);
    };

    const toggle = (active: boolean) =>
        classNames(
            'rounded-md px-2.5 py-1 text-xs transition-colors',
            active ? 'bg-fireflyBrand text-white' : 'text-second hover:text-main',
        );

    return (
        <div>
            <div className="sticky top-0 z-10 -mx-2 mb-8 flex flex-wrap items-center gap-3 bg-bg px-2 py-3">
                <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-secondaryLine px-3 py-1.5 text-second focus-within:border-fireflyBrand">
                    <SearchIcon className="size-4 shrink-0" />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search by name, keyword or Figma frame"
                        className="w-full bg-transparent text-sm text-main outline-none placeholder:text-third"
                    />
                </label>
                <div className="flex rounded-lg border border-secondaryLine p-0.5">
                    {(['outline', 'filled'] as const).map((value) => (
                        <button
                            key={value}
                            type="button"
                            className={toggle(variant === value)}
                            onClick={() => setVariant(value)}
                        >
                            {value}
                        </button>
                    ))}
                </div>
                <div className="flex rounded-lg border border-secondaryLine p-0.5">
                    {SIZES.map((value) => (
                        <button
                            key={value}
                            type="button"
                            className={toggle(size === value)}
                            onClick={() => setSize(value)}
                        >
                            {value}
                        </button>
                    ))}
                </div>
                <div className="flex rounded-lg border border-secondaryLine p-0.5">
                    {SOURCES.map((value) => (
                        <button
                            key={value}
                            type="button"
                            className={toggle(source === value)}
                            onClick={() => setSource(value)}
                        >
                            {value}
                        </button>
                    ))}
                </div>
                <span className="text-xs text-third">{total} icons</span>
            </div>

            {groups.map((group) => (
                <section key={group.category} className="mb-10">
                    <h2 className="mb-3 text-sm font-semibold capitalize text-second">
                        {group.category} <span className="font-normal text-third">· {group.entries.length}</span>
                    </h2>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-3">
                        {group.entries.map((entry) => (
                            <IconCard
                                key={entry.name}
                                entry={entry}
                                variant={variant}
                                size={size}
                                copied={copied === entry.name}
                                onCopy={onCopy}
                            />
                        ))}
                    </div>
                </section>
            ))}
            {total === 0 ? <p className="py-16 text-center text-sm text-third">No icon matches “{query}”.</p> : null}
        </div>
    );
});
