import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

/** "Show/Hide low value assets" pill footer shared by the Crypto, Stocks and Send lists (Figma 2290:3131). */
export const SmallAssetsToggle = memo(function SmallAssetsToggle({
    showSmall,
    onToggle,
    className,
}: {
    showSmall: boolean;
    onToggle: () => void;
    className?: string;
}) {
    return (
        <ClickableButton
            className={cn(
                'mx-4 mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-ui-v2-surface-base px-3 text-medium font-medium text-main duration-100 hover:opacity-80',
                className,
            )}
            onClick={onToggle}
        >
            <span>{showSmall ? <Trans>Hide low value assets</Trans> : <Trans>Show low value assets</Trans>}</span>
            <ChevronDownIcon
                width={14}
                height={14}
                className={showSmall ? 'rotate-180 transition-transform' : 'transition-transform'}
            />
        </ClickableButton>
    );
});
