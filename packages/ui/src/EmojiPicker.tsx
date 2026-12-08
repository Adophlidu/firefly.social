'use client';

import '#/Tooltip.css';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useStateStable } from '@dimensiondev/hooks/useStateStable';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { EmojiPickerPlaceholder } from '@dimensiondev/ui/EmojiPickerPlaceholder';
import TippyComponent, { type TippyProps } from '@tippyjs/react';
import type { PickerProps, Theme } from 'emoji-picker-react';
import {
    type ComponentType,
    type ForwardRefExoticComponent,
    lazy,
    memo,
    type ReactElement,
    Suspense,
    useState,
} from 'react';

import type { TouchTarget } from '#/touchTargetClassName.js';

const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;

const EmojiPickerReact = lazy(() =>
    import('emoji-picker-react').then((mod) => ({
        default: (mod.default ?? mod) as unknown as ComponentType<PickerProps>,
    })),
);

export interface EmojiPickerProps {
    children: ReactElement;
    theme?: 'light' | 'dark';
    onSelect: (emoji: string) => void;
    onOpen?: () => void;
    /** Accessible name of the trigger button, such as "Emoji". */
    label?: string;
    /** Below `md`, stretch the trigger's hit area without changing how it looks. See `ClickableButton`. */
    touchTarget?: TouchTarget;
}

export const EmojiPicker = memo(function EmojiPicker({
    children,
    theme = 'light',
    onSelect,
    onOpen,
    label,
    touchTarget,
}: EmojiPickerProps) {
    const isMedium = useIsMedium();
    const [open, setOpen] = useState(false);
    const [opened] = useStateStable(open);

    const handleOpen = () => {
        setOpen(true);
        onOpen?.();
    };

    const handleSelect = (emoji: string) => {
        onSelect(emoji);
        if (isMedium) setOpen(false);
    };

    const picker = opened ? (
        <Suspense fallback={<EmojiPickerPlaceholder />}>
            <EmojiPickerReact
                skinTonesDisabled
                previewConfig={{ showPreview: false }}
                height={300}
                theme={theme as Theme}
                lazyLoadEmojis={!isMedium}
                width={isMedium ? 350 : '100%'}
                className={isMedium ? undefined : '!border-none'}
                onEmojiClick={({ emoji }) => handleSelect(emoji)}
            />
        </Suspense>
    ) : (
        <EmojiPickerPlaceholder />
    );

    if (isMedium) {
        return (
            <Tippy
                visible={open}
                onClickOutside={() => setOpen(false)}
                content={picker}
                placement="top"
                // Tippy default maxWidth is 350 with 9px content padding, which
                // squeezes the 350px picker while the skeleton stays full width.
                maxWidth="none"
                className="!bg-transparent [&>.tippy-content]:!p-0"
                duration={200}
                arrow={false}
                interactive
                appendTo={() => document.body}
            >
                <div onClick={handleOpen}>{children}</div>
            </Tippy>
        );
    }

    return (
        <>
            <ClickableButton
                className="text-main focus-visible:ring-highlight flex items-center gap-1 rounded focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={label}
                touchTarget={touchTarget}
                onClick={handleOpen}
            >
                {children}
            </ClickableButton>
            <BottomSheet
                open={open}
                onClose={() => setOpen(false)}
                dialogPanelClassName={theme === 'dark' ? '!bg-[#222222]' : '!bg-primaryBottom'}
            >
                {picker}
            </BottomSheet>
        </>
    );
});
