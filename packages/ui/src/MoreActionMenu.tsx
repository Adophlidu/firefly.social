'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { Tooltip, type TooltipProps } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Menu, MenuButton, type MenuButtonProps, type MenuProps } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import {
    cloneElement,
    type ElementType,
    isValidElement,
    type MouseEvent,
    type ReactElement,
    type ReactNode,
    useEffect,
    useRef,
} from 'react';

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
     * When `true` (default), the panel child gets the `MenuItems` `transition` prop
     * plus the standard fade/scale classes. Set to `false` if the panel supplies
     * its own transition.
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
    /**
     * On narrow viewports (`!useIsMedium`), `sheet` (default) opens the panel in a `BottomSheet`.
     * Use `menu` to keep the anchored Headless panel (e.g. an inline @-mention chip).
     */
    mobilePresentation?: 'sheet' | 'menu';
}

function MenuOpenSync({ open, onChange }: { open: boolean; onChange?: (open: boolean) => void }) {
    useEffect(() => {
        onChange?.(open);
    }, [open, onChange]);
    return null;
}

function pointerTarget(event: PointerEvent) {
    if (event.target instanceof Element) return event.target;
    if (event.target instanceof Node) return event.target.parentElement;
    return null;
}

/**
 * Headless closes a menu on `pointerup`, and skips that listener when it treats the
 * device as touch (`navigator.maxTouchPoints > 0` on a Mac). The trigger still toggles
 * on `pointerdown`, so the panel can only be dismissed by clicking it again. Close on
 * the outside `pointerdown` instead. The open trigger and the panel are excluded so
 * choosing an option, or pressing the trigger, still runs their own handlers.
 */
function DismissMenuOnOutsidePointer({ open, close }: { open: boolean; close: () => void }) {
    const closeRef = useRef(close);
    closeRef.current = close;

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (event: PointerEvent) => {
            if (event.button !== 0) return;
            const target = pointerTarget(event);
            if (!target) return;
            if (target.closest('[role="menu"]')) return;
            if (target.closest('[aria-haspopup="menu"][aria-expanded="true"]')) return;
            closeRef.current();
        };

        document.addEventListener('pointerdown', onPointerDown, true);
        return () => document.removeEventListener('pointerdown', onPointerDown, true);
    }, [open]);

    return null;
}

function renderPanelChildren(children: MoreActionMenuProps['children'], ctx: MoreActionMenuRenderContext): ReactNode {
    if (typeof children === 'function') {
        return children(ctx);
    }
    return children;
}

interface TransitionPanelProps {
    className?: string;
    transition?: boolean;
    portal?: boolean;
    modal?: boolean;
    anchor?: unknown;
}

/** `data-[closed]` is the enter-from/leave-to state; the base classes are the resting state. */
const PANEL_TRANSITION_CLASS =
    'transform-gpu transition ease-out duration-100 data-[closed]:ease-in data-[closed]:duration-75 data-[closed]:scale-95 data-[closed]:opacity-0';

/** Flatten MenuGroup chrome so it does not double-card inside BottomSheet. */
const SHEET_PANEL_CLASS = 'relative w-full min-w-0 max-w-none border-0 bg-transparent py-0 shadow-none rounded-none';

function prepareSheetPanel(panel: ReactNode): ReactNode {
    if (!isValidElement<TransitionPanelProps>(panel)) return panel;
    return cloneElement(panel as ReactElement<TransitionPanelProps>, {
        portal: false,
        modal: false,
        transition: false,
        // Disable Floating UI so MenuItems stay inside the sheet.
        anchor: false,
        className: cn(panel.props.className, SHEET_PANEL_CLASS),
    });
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
    mobilePresentation = 'sheet',
}: MoreActionMenuProps) {
    const { t } = useLingui();
    const isMedium = useIsMedium();
    const useSheet = !isMedium && mobilePresentation === 'sheet';

    if (hidden) return null;

    if (renderMenu) {
        return (
            <Menu as={menuAs} className={cn('relative', className, menuClassName)} onClick={menuOnClick}>
                {({ open, close }) => (
                    <>
                        {onMenuOpenChange ? <MenuOpenSync open={open} onChange={onMenuOpenChange} /> : null}
                        <DismissMenuOnOutsidePointer open={open} close={close} />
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

    // Custom `menuButton` nodes skip the default MenuButton, so merge onTriggerClick
    // the same way (login gating in apps/web relies on it).
    const resolvedMenuButton =
        menuButton && isValidElement<{ onClick?: (event: MouseEvent<HTMLElement>) => void }>(menuButton)
            ? cloneElement(menuButton, {
                  onClick: (event: MouseEvent<HTMLElement>) => {
                      event.stopPropagation();
                      onTriggerClick?.(event as MouseEvent<HTMLButtonElement>);
                      menuButton.props.onClick?.(event);
                  },
              })
            : menuButton;

    return (
        <Menu as={menuAs} className={cn('relative', className, menuClassName)} onClick={menuOnClick}>
            {({ open, close }) => {
                const ctx: MoreActionMenuRenderContext = { open, close };
                const panelChildren = renderPanelChildren(children, ctx);
                // The `transition` prop on `MenuItems` animates via data attributes
                // instead of the legacy `Transition` wrapper, whose ref guard throws
                // when the panel child happens to render null on the open commit.
                const desktopPanel =
                    useTransition && isValidElement<TransitionPanelProps>(panelChildren)
                        ? cloneElement(panelChildren, {
                              transition: true,
                              className: cn(PANEL_TRANSITION_CLASS, panelChildren.props.className),
                          })
                        : panelChildren;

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
                        {useSheet ? null : <DismissMenuOnOutsidePointer open={open} close={close} />}
                        {resolvedMenuButton ? (
                            resolvedMenuButton
                        ) : tooltip ? (
                            <Tooltip content={tooltip} placement="top" {...tooltipProps}>
                                {trigger}
                            </Tooltip>
                        ) : (
                            trigger
                        )}
                        {useSheet ? (
                            <BottomSheet open={open} onClose={close}>
                                {prepareSheetPanel(panelChildren)}
                            </BottomSheet>
                        ) : (
                            desktopPanel
                        )}
                    </>
                );
            }}
        </Menu>
    );
}
