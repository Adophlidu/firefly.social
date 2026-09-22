'use client';

import { BOOKMARK_SOURCES } from '@dimensiondev/constants/computed';
import type { BookmarkSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';

import { SourceTabs } from '#/components/SourceTabs/index.js';
import { SourceTab } from '#/components/SourceTabs/SourceTab.js';
import { resolveBookmarkUrl } from '#/helpers/resolveBookmarkUrl.js';
import { resolveSourceUIName } from '#/helpers/resolveSourceName.js';
import { captureBookmarkTabClick } from '#/providers/telemetry/captureBookmarkTabEvent.js';
import { captureBookmarkTokenViewEvent } from '#/providers/telemetry/captureTokenEvent.js';

interface Props {
    source: BookmarkSource;
}

export function BookmarkSourceTabs({ source }: Props) {
    return (
        <SourceTabs className="!static !z-auto">
            {BOOKMARK_SOURCES.map((s) => (
                <SourceTab
                    key={s}
                    href={resolveBookmarkUrl(s)}
                    isActive={s === source}
                    className="whitespace-nowrap !px-2 text-base md:!h-[45px] md:!px-4 md:!py-2.5"
                    onClick={() => {
                        captureBookmarkTabClick(s);
                        if (s === Source.Tokens) captureBookmarkTokenViewEvent('direct');
                    }}
                >
                    {resolveSourceUIName(s)}
                </SourceTab>
            ))}
        </SourceTabs>
    );
}
