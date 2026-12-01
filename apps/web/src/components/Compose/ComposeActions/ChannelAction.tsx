import type { SocialSource } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useRef, useState } from 'react';

import { ChannelSearchPanel } from '#/components/Compose/ChannelSearchPanel.js';
import type { ComposeActionTriggerProps } from '#/components/Compose/ComposeActions/types.js';
import { usePillStyles } from '#/components/Compose/ComposeActions/usePillStyles.js';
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
    const styles = usePillStyles();
    const { channel } = useCompositePost();
    const pillRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);

    const renderButtonContent = (expanded: boolean) => (
        <>
            <SocialSourceIcon source={source} size={14} />

            <span className="text-[14px] leading-[18px]">
                {channel[source] ? resolveChannelName(channel[source]) : null}
            </span>
            {!hasError ? (
                <ChevronDownIcon
                    className={cn('size-4 transition-transform', styles.chevron, expanded ? '' : '-rotate-90')}
                    aria-hidden="true"
                />
            ) : null}
        </>
    );

    if (isMedium)
        return (
            <div ref={pillRef} className={styles.pill}>
                <button
                    type="button"
                    className={cn(
                        'flex cursor-pointer items-center gap-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                        styles.text,
                    )}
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
        <div className={styles.pill}>
            <ClickableButton
                className={cn(
                    'flex items-center gap-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                    styles.text,
                )}
                onClick={() => setOpen(true)}
            >
                {renderButtonContent(open)}
            </ClickableButton>
            <BottomSheet open={open} onClose={() => setOpen(false)}>
                <ChannelSearchPanel source={source} onSelected={() => setOpen(false)} className="md:max-h-[192px]" />
            </BottomSheet>
        </div>
    );
});
