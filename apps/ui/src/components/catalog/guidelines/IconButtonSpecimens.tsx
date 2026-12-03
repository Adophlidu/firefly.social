'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { PlayIcon } from '@dimensiondev/icons/PlayIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { memo } from 'react';

import { Specimen } from '#/app/guidelines/RuleList.js';

// Tippy clones its child to attach a ref, so every IconButton has to originate in a client component.

export const IconButtonScale = memo(function IconButtonScale() {
    return (
        <div className="flex flex-wrap items-end gap-8">
            {(['sm', 'md', 'lg'] as const).map((size) => (
                <div key={size} className="flex flex-col items-center gap-2">
                    <div className="rounded-lg outline-dashed outline-1 outline-third">
                        <IconButton icon={MoreIcon} label={`More (${size})`} size={size} className="text-main" />
                    </div>
                    <span className="font-mono text-xs text-second">
                        {size} · {size === 'sm' ? '28 / 16' : size === 'md' ? '32 / 20' : '36 / 24'}
                    </span>
                </div>
            ))}
        </div>
    );
});

export const IconButtonDosAndDonts = memo(function IconButtonDosAndDonts() {
    return (
        <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
            <Specimen
                verdict="do"
                caption="IconButton with a Firefly icon and a label: tooltip, accessible name and hover background come with it."
            >
                <IconButton icon={CloseIcon} label="Close" className="text-main" />
            </Specimen>
            <Specimen
                verdict="dont"
                caption="A bare <button> around an icon: no tooltip, no accessible name, no hover feedback."
            >
                <button type="button" className="text-main">
                    <CloseIcon className="size-5" />
                </button>
            </Specimen>
            <Specimen
                verdict="do"
                caption='shape="circle" where the surface around it is round, such as a media control.'
            >
                <IconButton icon={PlayIcon} label="Play" shape="circle" className="text-main" />
            </Specimen>
            <Specimen
                verdict="dont"
                caption="Custom sizes or padding (size-[30px], p-2): the button no longer lines up with the rest of the row."
            >
                <button
                    type="button"
                    className="flex size-[30px] items-center justify-center rounded p-2 text-main hover:bg-lightBg"
                >
                    <MoreIcon className="size-[22px]" />
                </button>
            </Specimen>
            <Specimen
                verdict="do"
                caption="Tooltip around the whole button: it is anchored to the border box, level with its neighbours."
            >
                <Tooltip content="More" placement="top">
                    <button
                        type="button"
                        aria-label="More"
                        className="flex size-8 items-center justify-center rounded-lg border border-lightLineSecond text-main"
                    >
                        <MoreIcon className="size-5" />
                    </button>
                </Tooltip>
            </Specimen>
            <Specimen
                verdict="dont"
                caption="Tooltip around the icon inside the button: it is anchored to the glyph and sits lower than the one next to it."
            >
                <button
                    type="button"
                    aria-label="More"
                    className="flex size-8 items-center justify-center rounded-lg border border-lightLineSecond text-main"
                >
                    <Tooltip content="More" placement="top">
                        <MoreIcon className="size-5" />
                    </Tooltip>
                </button>
            </Specimen>
        </div>
    );
});
