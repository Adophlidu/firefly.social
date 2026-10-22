'use client';

import { useCopyText } from '@dimensiondev/hooks/useCopyText';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';

export interface CopyTextButtonProps extends Omit<IconButtonProps, 'icon' | 'label' | 'iconProps'> {
    text: string;
    /** Called with the copied text right after it's written to the clipboard. */
    onCopied?: (text: string) => void;
}

/**
 * Copy-to-clipboard icon button. It usually sits inline next to a value, so it defaults to `sm`
 * and cancels its box with negative block margins to keep the text row's height.
 */
export function CopyTextButton({ text, size = 'sm', className, onCopied, ...rest }: CopyTextButtonProps) {
    const { t } = useLingui();
    const [copied, handleCopy] = useCopyText(text);

    return (
        <IconButton
            {...rest}
            size={size}
            icon={copied ? CheckIcon : CopyIcon}
            label={copied ? t`Copied` : t`Copy`}
            iconProps={copied ? { className: 'text-highlight' } : undefined}
            className={cn('-my-1.5 align-middle', className)}
            onClick={(event) => {
                rest.onClick?.(event);
                handleCopy();
                onCopied?.(text);
            }}
        />
    );
}
