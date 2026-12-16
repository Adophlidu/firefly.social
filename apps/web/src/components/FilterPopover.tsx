'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { BottomSheet, type BottomSheetProps } from '@dimensiondev/ui/BottomSheet';
import { Tooltip, type TooltipProps } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Popover, PopoverButton, PopoverPanel, type PopoverPanelProps } from '@headlessui/react';
import { type ButtonHTMLAttributes, type ReactNode, useCallback, useState } from 'react';

export interface FilterPopoverRenderContext {
    open: boolean;
    close: () => void;
}

type TriggerContent = ReactNode | ((ctx: FilterPopoverRenderContext) => ReactNode);
// React 19's ButtonHTMLAttributes no longer indexes `data-*`; callers still forward them.
type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'> & {
    [key: `data-${string}`]: string | number | boolean | undefined;
};
type ButtonPropsInput = ButtonProps | ((ctx: FilterPopoverRenderContext) => ButtonProps | undefined);

export interface FilterPopoverProps {
    className?: string;
    /** Icon / label inside the default trigger button. May be a render prop for `open`. */
    button: TriggerContent;
    buttonProps?: ButtonPropsInput;
    tooltip?: ReactNode;
    tooltipProps?: Partial<Omit<TooltipProps, 'content' | 'children'>>;
    /**
     * Desktop anchored panel chrome. Mobile uses BottomSheet and drops these
     * so the sheet does not double-card. Default includes `absolute right-0 top-10`
     * card styles; pass `panelChrome={false}` when supplying full desktop classes
     * (e.g. `anchor` panels).
     */
    panelClassName?: string;
    /** Extra Headless `PopoverPanel` props for desktop (anchor, portal, style, …). */
    panelProps?: Omit<PopoverPanelProps, 'as' | 'children' | 'className' | 'transition'>;
    /**
     * When `false`, skip the default desktop card/position classes so `panelClassName`
     * owns the look (select dropdowns that already define their own panel chrome).
     */
    panelChrome?: boolean;
    /** Forwarded to the mobile `BottomSheet` (tall panels, full-bleed sheets, …). */
    sheetProps?: Pick<
        BottomSheetProps,
        'dialogPanelClassName' | 'enableOverflow' | 'enableBackdrop' | 'fillHeight' | 'hiddenTopLine' | 'modal'
    >;
    /**
     * Panel body. Receives `close` when the caller needs to dismiss after an
     * action (e.g. open login). Prefer leaving the panel open for multi-select filters.
     */
    children: TriggerContent;
    /**
     * On narrow viewports (`!useIsMedium`), `sheet` (default) opens a BottomSheet.
     * Use `popover` to keep the anchored Headless panel.
     */
    mobilePresentation?: 'sheet' | 'popover';
    /** The mobile sheet was opened or closed by the user; not called for the anchored panel. */
    onSheetOpenChange?: (open: boolean) => void;
}

function renderContent(content: TriggerContent, ctx: FilterPopoverRenderContext): ReactNode {
    return typeof content === 'function' ? content(ctx) : content;
}

function resolveButtonProps(buttonProps: ButtonPropsInput | undefined, ctx: FilterPopoverRenderContext): ButtonProps {
    return (typeof buttonProps === 'function' ? buttonProps(ctx) : buttonProps) ?? {};
}

const DEFAULT_PANEL_CHROME =
    'absolute right-0 top-10 z-50 flex flex-col rounded-lg bg-lightBottom text-main shadow-lightS3 dark:bg-darkBottom';

function MobileSheetFilterPopover({
    className,
    button,
    buttonProps,
    tooltip,
    tooltipProps,
    sheetProps,
    children,
    onSheetOpenChange,
}: Omit<FilterPopoverProps, 'panelClassName' | 'panelProps' | 'panelChrome' | 'mobilePresentation'>) {
    const [open, setOpen] = useState(false);
    const close = useCallback(() => {
        setOpen(false);
        onSheetOpenChange?.(false);
    }, [onSheetOpenChange]);
    const ctx: FilterPopoverRenderContext = { open, close };
    const {
        className: buttonClassName,
        onClick: buttonOnClick,
        disabled,
        ...restButtonProps
    } = resolveButtonProps(buttonProps, ctx);

    const trigger = (
        <button
            type="button"
            disabled={disabled}
            className={buttonClassName}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={(event) => {
                buttonOnClick?.(event);
                if (event.defaultPrevented) return;
                setOpen(!open);
                onSheetOpenChange?.(!open);
            }}
            {...restButtonProps}
        >
            {renderContent(button, ctx)}
        </button>
    );

    return (
        <div className={cn('relative', className)}>
            {tooltip ? (
                <Tooltip content={tooltip} placement="top" {...tooltipProps}>
                    {trigger}
                </Tooltip>
            ) : (
                trigger
            )}
            <BottomSheet open={open} onClose={close} {...sheetProps}>
                {renderContent(children, ctx)}
            </BottomSheet>
        </div>
    );
}

/**
 * Trigger + panel: anchored Headless popover on desktop, BottomSheet
 * (“draggable popover”) on mobile — same split as MoreActionMenu.
 */
export function FilterPopover({
    className,
    button,
    buttonProps,
    tooltip,
    tooltipProps,
    panelClassName,
    panelProps,
    panelChrome = true,
    sheetProps,
    children,
    mobilePresentation = 'sheet',
    onSheetOpenChange,
}: FilterPopoverProps) {
    const isMedium = useIsMedium();
    const useSheet = !isMedium && mobilePresentation === 'sheet';

    if (useSheet) {
        return (
            <MobileSheetFilterPopover
                className={className}
                button={button}
                buttonProps={buttonProps}
                tooltip={tooltip}
                tooltipProps={tooltipProps}
                sheetProps={sheetProps}
                onSheetOpenChange={onSheetOpenChange}
            >
                {children}
            </MobileSheetFilterPopover>
        );
    }

    return (
        <Popover className={cn('relative', className)}>
            {({ open, close }) => {
                const ctx: FilterPopoverRenderContext = { open, close };
                const { className: buttonClassName, ...restButtonProps } = resolveButtonProps(buttonProps, ctx);
                const trigger = (
                    <PopoverButton className={buttonClassName} {...restButtonProps}>
                        {renderContent(button, ctx)}
                    </PopoverButton>
                );
                return (
                    <>
                        {tooltip ? (
                            <Tooltip content={tooltip} placement="top" {...tooltipProps}>
                                {trigger}
                            </Tooltip>
                        ) : (
                            trigger
                        )}
                        <PopoverPanel
                            {...panelProps}
                            className={cn(panelChrome ? DEFAULT_PANEL_CHROME : undefined, panelClassName)}
                            transition
                        >
                            {renderContent(children, ctx)}
                        </PopoverPanel>
                    </>
                );
            }}
        </Popover>
    );
}
