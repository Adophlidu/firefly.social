'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { GridIcon } from '@dimensiondev/icons/GridIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Plural, Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ClickableButton } from '#/ClickableButton.js';

export interface MiniAppChipApp {
    name: string;
    iconUrl?: string;
}

export interface MiniAppChipProps {
    apps: MiniAppChipApp[];
    onOpen: () => void;
    className?: string;
}

const MiniAppIcon = memo(function MiniAppIcon({ app, className }: { app: MiniAppChipApp; className?: string }) {
    const [failed, setFailed] = useState(false);
    const box = cn('bg-lightBg size-6 shrink-0 overflow-hidden rounded-md', className);

    if (!app.iconUrl || failed) {
        return (
            <span className={cn(box, 'text-second flex items-center justify-center')}>
                <GridIcon width={14} height={14} />
            </span>
        );
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            className={cn(box, 'object-cover')}
            src={app.iconUrl}
            alt={app.name}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
});

/** One-line stand-in for collapsed Mini App / frame embeds in a feed post. */
export const MiniAppChip = memo<MiniAppChipProps>(function MiniAppChip({ apps, onOpen, className }) {
    if (!apps.length) return null;

    const [first] = apps;
    const isMultiple = apps.length > 1;

    return (
        <ClickableButton
            className={cn(
                'border-line hover:bg-bg mt-2 flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left',
                className,
            )}
            data-prevent-progress="true"
            onClick={onOpen}
        >
            <span className="flex shrink-0 items-center">
                {apps.slice(0, 3).map((app, index) => (
                    <MiniAppIcon
                        key={`${app.name}-${index}`}
                        app={app}
                        className={cn({ 'ring-primaryBottom -ml-2 ring-2': index > 0 })}
                    />
                ))}
            </span>
            <span className="text-main text-medium min-w-0 flex-1 truncate font-bold">
                {isMultiple ? <Plural value={apps.length} one="# Mini App" other="# Mini Apps" /> : first.name}
                {isMultiple ? null : (
                    <span className="text-second font-normal">
                        {' · '}
                        <Trans>Mini App</Trans>
                    </span>
                )}
            </span>
            <span className="text-second text-medium flex shrink-0 items-center">
                {isMultiple ? <Trans>View</Trans> : <Trans>Open</Trans>}
                <ChevronRightIcon width={16} height={16} />
            </span>
        </ClickableButton>
    );
});
