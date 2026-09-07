import type { SocialSource } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Popover as PopoverModal } from '@dimensiondev/ui/Popover';
import { classNames } from '@dimensiondev/utils/classNames';
import { Popover, PopoverButton } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { memo, useState } from 'react';

import { ChannelSearchPanel } from '#/components/Compose/ChannelSearchPanel.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { resolveChannelName } from '#/helpers/resolveChannelName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';

interface ActionProps {
    hasError: boolean;
    source: SocialSource;
}

export const ChooseChannelAction = memo(function ChooseChannelAction({ hasError, source }: ActionProps) {
    const isMedium = useIsMedium();
    const { channel } = useCompositePost();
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
            <Popover as="div" className="relative">
                {({ open: expanded, close }) => (
                    <>
                        <PopoverButton
                            className="flex cursor-pointer items-center gap-1 text-main focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={hasError}
                        >
                            {renderButtonContent(expanded)}
                        </PopoverButton>
                        <ChannelSearchPanel source={source} onSelected={close} className="md:max-h-[192px]" />
                    </>
                )}
            </Popover>
        );

    return (
        <>
            <ClickableButton
                className="flex items-center gap-1 text-main focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => setOpen(true)}
            >
                {renderButtonContent(open)}
            </ClickableButton>
            <PopoverModal open={open} onClose={() => setOpen(false)}>
                <ChannelSearchPanel source={source} onSelected={() => setOpen(false)} className="md:max-h-[192px]" />
            </PopoverModal>
        </>
    );
});
