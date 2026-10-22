'use client';

import { Tooltip, type TooltipProps } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Menu, MenuButton, type MenuButtonProps, type MenuProps, Transition } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import { type ElementType, Fragment, type MouseEvent, type ReactNode, useEffect } from 'react';

export interface MoreActionMenuRenderContext {
    open: boolean;
    close: () => void;
}

function stopEvent(event: MouseEvent | TouchEvent) {
    event.stopPropagation();
    event.preventDefault();
}

export interface MoreActionMenuProps extends Omit<MenuProps<'div' | 'span'>, 'children' | 'as' | 'className'> {
    className?: string;
    /** Class on the `Menu` root. */
    menuClassName?: string;
    /** Headless `Menu` element; default `div`. */
    menuAs?: 'div' | 'span';
    /** `onClick` on the `Menu` root; defaults to stop+prevent. */
    menuOnClick?: (event: MouseEvent) => void;
    disabled?: boolean;
    /**
     * When `true` (default), the panel is wrapped in the standard `Transition`.
     * Set to `false` if the panel uses `MenuItems transition` or supplies its own `Transition`.
     */
    useTransition?: boolean;
    /** @deprecated use buttonProps.className */
    buttonClassName?: string;
    /**
     * Content inside the default `MenuButton` (ignored when `menuButton` or `renderMenu` is set).
     */
    button?: ReactNode;
    /**
     * Replaces the default `MenuButton`+`button` pattern (e.g. a fully custom `MenuButton`).
     */
    menuButton?: ReactNode;
    buttonProps?: Omit<MenuButtonProps, 'as' | 'className'> & { as?: ElementType; className?: string };
    /**
     * Tooltip anchored to the whole default `MenuButton` (its border box), so it sits at the
     * same offset as the tooltips of neighbouring buttons. Wrapping the icon in `button` with
     * a `Tooltip` instead anchors it to the icon, inside the button's padding. Ignored when
     * `menuButton` or `renderMenu` is set.
     */
    tooltip?: ReactNode;
    /** Passed to the tooltip; `placement` defaults to `top`. */
    tooltipProps?: Partial<Omit<TooltipProps, 'content' | 'children'>>;
    /**
     * `Menu` render-prop API: you render trigger + panel. `button` / `menuButton` / `useTransition` are not used.
     */
    renderMenu?: (ctx: MoreActionMenuRenderContext) => ReactNode;
    /**
     * Panel only (or pass a function to receive `open` / `close` for the panel), when not using `renderMenu`.
     */
    children?: ReactNode | ((ctx: MoreActionMenuRenderContext) => ReactNode);
    /** Notifies when the menu opens or closes (replaces ad-hoc `useEffect` on `open`). */
    onMenuOpenChange?: (open: boolean) => void;
    /** Hide the menu entirely (e.g. a hacked wallet). */
    hidden?: boolean;
    /** Runs after the trigger click is stopped; call `preventDefault()` to block opening. */
    onTriggerClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}

function MenuOpenSync({ open, onChange }: { open: boolean; onChange?: (open: boolean) => void }) {
    useEffect(() => {
        onChange?.(open);
    }, [open, onChange]);
    return null;
}

function renderPanelChildren(children: MoreActionMenuProps['children'], ctx: MoreActionMenuRenderContext): ReactNode {
    if (typeof children === 'function') {
        return children(ctx);
    }
    return children;
}

export function MoreActionMenu({
    disabled,
    button,
    children,
    className,
    menuClassName,
    buttonClassName,
    hidden = false,
    onTriggerClick,
    buttonProps,
    tooltip,
    tooltipProps,
    renderMenu,
    useTransition = true,
    menuAs = 'div',
    menuOnClick = stopEvent,
    menuButton,
    onMenuOpenChange,
}: MoreActionMenuProps) {
    const { t } = useLingui();

    if (hidden) return null;

    if (renderMenu) {
        return (
            <Menu as={menuAs} className={cn('relative', className, menuClassName)} onClick={menuOnClick}>
                {({ open, close }) => (
                    <>
                        {onMenuOpenChange ? <MenuOpenSync open={open} onChange={onMenuOpenChange} /> : null}
                        {renderMenu({ open, close })}
                    </>
                )}
            </Menu>
        );
    }

    const {
        className: buttonClassFromProps,
        onClick: buttonOnClickFromProps,
        as: _as,
        ...restButtonProps
    } = buttonProps ?? {};
    const mergedButtonClass = cn(
        'text-lightMain flex shrink-0 items-center transition duration-100 active:scale-90',
        buttonClassFromProps,
        buttonClassName,
    );

    const handleMenuButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        onTriggerClick?.(event);
        buttonOnClickFromProps?.(event);
    };

    return (
        <Menu as={menuAs} className={cn('relative', className, menuClassName)} onClick={menuOnClick}>
            {({ open, close }) => {
                const ctx: MoreActionMenuRenderContext = { open, close };
                const panel = useTransition ? (
                    <Transition
                        as={Fragment}
                        enter="transition ease-out duration-100"
                        enterFrom="transform-gpu opacity-0 scale-95"
                        enterTo="transform-gpu opacity-100 scale-100"
                        leave="transition ease-in duration-75"
                        leaveFrom="transform-gpu opacity-100 scale-100"
                        leaveTo="transform-gpu opacity-0 scale-95"
                    >
                        {renderPanelChildren(children, ctx)}
                    </Transition>
                ) : (
                    renderPanelChildren(children, ctx)
                );

                const trigger = (
                    <MenuButton
                        disabled={disabled}
                        className={mergedButtonClass}
                        aria-label={t`More`}
                        onClick={handleMenuButtonClick}
                        {...restButtonProps}
                    >
                        {button}
                    </MenuButton>
                );

                return (
                    <>
                        {onMenuOpenChange ? <MenuOpenSync open={open} onChange={onMenuOpenChange} /> : null}
                        {menuButton ? (
                            menuButton
                        ) : tooltip ? (
                            <Tooltip content={tooltip} placement="top" {...tooltipProps}>
                                {trigger}
                            </Tooltip>
                        ) : (
                            trigger
                        )}
                        {panel}
                    </>
                );
            }}
        </Menu>
    );
}
