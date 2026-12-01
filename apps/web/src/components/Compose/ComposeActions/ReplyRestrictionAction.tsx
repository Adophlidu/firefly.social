import { ENABLED_REPLY_SETTINGS_POST_SOURCES } from '@dimensiondev/constants/computed';
import { RestrictionType } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { ReplyRestrictionText } from '@dimensiondev/ui/ReplyRestrictionText';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useRef, useState } from 'react';

import type { ComposeActionTriggerProps } from '#/components/Compose/ComposeActions/types.js';
import { usePillStyles } from '#/components/Compose/ComposeActions/usePillStyles.js';
import { ReplyRestriction } from '#/components/Compose/ReplyRestriction.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useValidRestrictionTypes } from '#/hooks/useValidRestrictionTypes.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

interface ActionProps extends ComposeActionTriggerProps {
    hasError: boolean;
}

export const ReplyRestrictionAction = memo(function ReplyRestrictionAction({
    hasError,
    expanded,
    onToggle,
}: ActionProps) {
    const isMedium = useIsMedium();
    const styles = usePillStyles();

    const { restriction, availableSources } = useCompositePost();
    const { updateRestriction } = useComposeStateStore();
    const validTypes = useValidRestrictionTypes(availableSources);

    const disabled =
        hasError ||
        !validTypes.length ||
        (validTypes.length === 1 && validTypes[0] === RestrictionType.Everyone) ||
        availableSources.some((x) => !ENABLED_REPLY_SETTINGS_POST_SOURCES.includes(x));
    const pillRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);

    const renderButtonContent = (expanded: boolean) => (
        <>
            <span className="text-[14px] leading-[18px]">
                <ReplyRestrictionText type={restriction} />
            </span>
            {!disabled ? (
                <ChevronDownIcon
                    className={cn('size-4 transition-transform', styles.chevron, expanded ? '' : '-rotate-90')}
                    aria-hidden="true"
                />
            ) : null}
        </>
    );

    if (disabled && restriction === RestrictionType.Everyone) return null;
    if (disabled)
        return (
            <div className={cn('flex gap-1 text-nowrap focus:outline-none', styles.pill, styles.text)}>
                {renderButtonContent(false)}
            </div>
        );

    if (isMedium) {
        return (
            <div ref={pillRef} className={cn('text-nowrap', styles.pill)}>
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
    }
    return (
        <div className={cn('text-nowrap', styles.pill)}>
            <ClickableButton
                className={cn(
                    'flex cursor-pointer gap-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                    styles.text,
                )}
                onClick={() => setOpen(true)}
                disabled={disabled}
            >
                {renderButtonContent(open)}
            </ClickableButton>
            <BottomSheet open={open} onClose={() => setOpen(false)}>
                <ReplyRestriction restriction={restriction} setRestriction={updateRestriction} />
            </BottomSheet>
        </div>
    );
});
