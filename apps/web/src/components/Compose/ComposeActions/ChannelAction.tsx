import type { SocialSource } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Popover as PopoverModal } from '@dimensiondev/ui/Popover';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, useRef, useState } from 'react';

import { ChannelSearchPanel } from '#/components/Compose/ChannelSearchPanel.js';
import type { ComposeActionTriggerProps } from '#/components/Compose/ComposeActions/types.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { resolveChannelName } from '#/helpers/resolveChannelName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';

interface ActionProps extends ComposeActionTriggerProps {
    hasError: boolean;
    source: SocialSource;
}

export const ChooseChannelAction = memo(function ChooseChannelAction({
    hasError,
    source,
    expanded,
    onToggle,
}: ActionProps) {
    const isMedium = useIsMedium();
    const { channel } = useCompositePost();
    const pillRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);

    const renderButtonContent = (expanded: boolean) => (
        <>
            <SocialSourceIcon className="size-4 text-secondary" mono width={20} height={20} source={source} />

            <span className="text-[14px] leading-[18px]">
                {channel[source] ? resolveChannelName(channel[source]) : null}
            </span>
            {!hasError ? (
                <ChevronDownIcon
                    className={classNames('size-4 text-secondary transition-transform', expanded ? '' : '-rotate-90')}
                    aria-hidden="true"
                />
            ) : null}
        </>
    );

    if (isMedium)
        return (
            <div ref={pillRef} className="rounded-lg border border-secondaryLine p-2">
                <button
                    type="button"
                    className="flex cursor-pointer items-center gap-1 text-main focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={hasError}
                    aria-haspopup="dialog"
                    aria-expanded={expanded}
                    onClick={() => {
                        if (pillRef.current) onToggle(pillRef.current);
                    }}
                >
                    {renderButtonContent(expanded)}
                </button>
            </div>
        );

    return (
        <div className="rounded-lg border border-secondaryLine p-2">
            <ClickableButton
                className="flex items-center gap-1 text-main focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => setOpen(true)}
            >
                {renderButtonContent(open)}
            </ClickableButton>
            <PopoverModal open={open} onClose={() => setOpen(false)}>
                <ChannelSearchPanel source={source} onSelected={() => setOpen(false)} className="md:max-h-[192px]" />
            </PopoverModal>
        </div>
    );
});
