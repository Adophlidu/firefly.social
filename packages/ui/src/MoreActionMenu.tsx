'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip, type TooltipProps } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Menu, MenuButton, type MenuButtonProps, MenuItems, type MenuProps } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import {
    Children,
    cloneElement,
    type ElementType,
    isValidElement,
    type MouseEvent,
    type ReactElement,
    type ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import { type TouchTarget, touchTargetClassName } from '#/touchTargetClassName.js';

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
     * Below `md`, stretch the default trigger's hit area to at least 44×44 (`'compact'`: 32×32) without
     * changing how it looks, for a bare glyph trigger. Ignored when `menuButton` or `renderMenu` is set.
     */
    touchTarget?: TouchTarget;
    /**
     * Content inside the default `MenuButton` (ignored when `menuButton` or `renderMenu` is set).
     */
    button?: ReactNode;
    /**
     * Replaces the default `MenuButton`+`button` pattern (e.g. a fully custom `MenuButton`).
     */
    menuButton?: ReactNode;
    buttonProps?: Omit<MenuButtonProps, 'as' | 'className'> & {
        as?: ElementType;
        className?: string;
    };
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
    dense?: boolean;
    children?: ReactNode;
}

/** `data-[closed]` is the enter-from/leave-to state; the base classes are the resting state. */
const PANEL_TRANSITION_CLASS =
    'transform-gpu transition ease-out duration-100 data-[closed]:ease-in data-[closed]:duration-75 data-[closed]:scale-95 data-[closed]:opacity-0';

/** Flatten MenuGroup chrome so it does not double-card inside BottomSheet. */
const SHEET_PANEL_CLASS = 'relative w-full min-w-0 max-w-none border-0 bg-transparent py-0 shadow-none rounded-none';

/**
 * Flatten `MenuGroup` (Headless `MenuItems`) into a plain panel for the BottomSheet.
 * `MenuItem` nodes are left alone: the sheet wraps them in a live Headless `Menu` /
 * `MenuItems`, so custom wrappers that render `MenuItem` internally still work without
 * call-site changes.
 */
function toSheetContent(node: ReactNode): ReactNode {
    if (node === null || node === undefined || typeof node === 'boolean') return null;
    if (typeof node === 'string' || typeof node === 'number') return node;
    if (Array.isArray(node)) {
        return Children.map(node, (child) => toSheetContent(child));
    }
    if (!isValidElement(node)) return node;

    if (node.type === MenuGroup) {
        const props = node.props as TransitionPanelProps;
        return (
            <div
                role="menu"
                className={cn(
                    'group/menu text-main flex w-full min-w-0 flex-col gap-2 overflow-hidden whitespace-nowrap text-base outline-none',
                    props.dense ? 'gap-0 py-1.5' : 'py-3',
                    typeof props.className === 'string' ? props.className : '',
                    SHEET_PANEL_CLASS,
                )}
            >
                {Children.map(props.children, (child) => toSheetContent(child))}
            </div>
        );
    }

    const props = node.props as { children?: ReactNode };
    if (props.children === null || props.children === undefined) return node;
    return cloneElement(node, undefined, toSheetContent(props.children));
}

/**
 * Call sites often wrap Headless `MenuButton` in `Tooltip` (or another single-child shell).
 * Find that `MenuButton` so the sheet path can keep it (it sits under our live `Menu`) and
 * attach a ref / login-gate `onClick` without replacing it with a plain button.
 */
function findHeadlessMenuButton(
    node: ReactNode,
): { menuButton: ReactElement; rebuild: (replacement: ReactElement) => ReactNode } | null {
    if (!isValidElement(node)) return null;
    if (node.type === MenuButton) {
        return { menuButton: node, rebuild: (replacement) => replacement };
    }
    const child = (node.props as { children?: ReactNode }).children;
    if (!isValidElement(child)) return null;
    const nested = findHeadlessMenuButton(child);
    if (!nested) return null;
    return {
        menuButton: nested.menuButton,
        rebuild: (replacement) => cloneElement(node, undefined, nested.rebuild(replacement)),
    };
}

function mergeButtonRefs(
    ...refs: Array<React.Ref<HTMLButtonElement> | undefined>
): (node: HTMLButtonElement | null) => void {
    return (node) => {
        for (const ref of refs) {
            if (!ref) continue;
            if (typeof ref === 'function') ref(node);
            else (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
        }
    };
}

/**
 * BottomSheet's Dialog can steal focus and close Headless right after open. For a short
 * window, click the live `MenuButton` again to reopen (skipping our sheet toggle). After
 * that window, a Headless close (item click / Escape) dismisses the sheet.
 */
function KeepHeadlessMenuOpenWithSheet({
    sheetOpen,
    menuOpen,
    menuButtonRef,
    reopeningRef,
    onSheetClose,
}: {
    sheetOpen: boolean;
    menuOpen: boolean;
    menuButtonRef: React.RefObject<HTMLButtonElement | null>;
    reopeningRef: React.MutableRefObject<boolean>;
    onSheetClose: () => void;
}) {
    const ignoreCloseUntilRef = useRef(0);

    useEffect(() => {
        if (!sheetOpen) return;
        ignoreCloseUntilRef.current = Date.now() + 400;
    }, [sheetOpen]);

    useEffect(() => {
        if (!sheetOpen || menuOpen) return;
        if (Date.now() < ignoreCloseUntilRef.current) {
            // Skip the sheet toggle on the live MenuButton; clear afterward for a
            // hidden reopen button that has no onClick of ours.
            reopeningRef.current = true;
            const id = requestAnimationFrame(() => {
                menuButtonRef.current?.click();
                reopeningRef.current = false;
            });
            return () => cancelAnimationFrame(id);
        }
        onSheetClose();
    }, [sheetOpen, menuOpen, menuButtonRef, reopeningRef, onSheetClose]);

    return null;
}

/**
 * Mobile sheet shell: one live Headless `Menu` for both the trigger `MenuButton` and the
 * `MenuItem` rows (including those nested in custom wrappers). BottomSheet is the chrome
 * with `modal={false}` so Dialog does not inert/scroll-lock the page under a short menu.
 */
function MobileSheetMoreActionMenu({
    disabled,
    button,
    children,
    className,
    menuClassName,
    buttonClassName,
    touchTarget,
    onTriggerClick,
    buttonProps,
    tooltip,
    tooltipProps,
    menuAs = 'div',
    menuOnClick = stopEvent,
    menuButton,
    onMenuOpenChange,
}: Omit<MoreActionMenuProps, 'hidden' | 'renderMenu' | 'mobilePresentation' | 'useTransition'>) {
    const { t } = useLingui();
    const [open, setOpen] = useState(false);
    const openMenuButtonRef = useRef<HTMLButtonElement>(null);
    const reopeningRef = useRef(false);
    const Root = menuAs;

    const {
        className: buttonClassFromProps,
        onClick: buttonOnClickFromProps,
        as: _as,
        ...restButtonProps
    } = buttonProps ?? {};
    const mergedButtonClass = cn(
        'text-lightMain flex shrink-0 items-center transition duration-100 active:scale-90',
        touchTargetClassName(touchTarget),
        buttonClassFromProps,
        buttonClassName,
    );

    const closeSheet = useCallback(() => setOpen(false), []);

    const gateTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        onTriggerClick?.(event);
        if (event.defaultPrevented) return false;
        buttonOnClickFromProps?.(event);
        if (event.defaultPrevented) return false;
        return true;
    };

    /** Sheet toggle for a real `MenuButton`; ignore clicks we fire only to reopen Headless. */
    const onLiveMenuButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
        if (reopeningRef.current) {
            reopeningRef.current = false;
            return;
        }
        if (!gateTriggerClick(event)) {
            event.preventDefault();
            return;
        }
        setOpen((current) => !current);
    };

    const headlessTrigger = menuButton ? findHeadlessMenuButton(menuButton) : null;

    return (
        <Root className={cn('relative', className, menuClassName)} onClick={menuOnClick}>
            <Menu as="div" className="contents">
                {({ open: menuOpen, close: headlessClose }) => {
                    const dismiss = () => {
                        setOpen(false);
                        headlessClose();
                    };

                    let trigger: ReactNode;
                    if (headlessTrigger) {
                        const headlessProps = headlessTrigger.menuButton.props as {
                            ref?: React.Ref<HTMLButtonElement>;
                            disabled?: boolean;
                            onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
                        };
                        trigger = headlessTrigger.rebuild(
                            cloneElement(headlessTrigger.menuButton, {
                                ref: mergeButtonRefs(openMenuButtonRef, headlessProps.ref),
                                disabled: disabled || headlessProps.disabled,
                                onClick: (event: MouseEvent<HTMLButtonElement>) => {
                                    onLiveMenuButtonClick(event);
                                    if (event.defaultPrevented) return;
                                    headlessProps.onClick?.(event);
                                },
                            } as Partial<typeof headlessProps> & {
                                ref: (node: HTMLButtonElement | null) => void;
                            }),
                        );
                    } else if (
                        menuButton &&
                        isValidElement<{
                            onClick?: (event: MouseEvent<HTMLElement>) => void;
                        }>(menuButton)
                    ) {
                        // Custom trigger without a Headless MenuButton: toggle the sheet only;
                        // a hidden MenuButton keeps Headless open while the sheet is up.
                        trigger = (
                            <>
                                <MenuButton
                                    ref={openMenuButtonRef}
                                    className="hidden"
                                    tabIndex={-1}
                                    aria-hidden="true"
                                />
                                {cloneElement(menuButton, {
                                    onClick: (event: MouseEvent<HTMLElement>) => {
                                        if (reopeningRef.current) {
                                            reopeningRef.current = false;
                                            return;
                                        }
                                        if (!gateTriggerClick(event as MouseEvent<HTMLButtonElement>)) return;
                                        setOpen((current) => !current);
                                        menuButton.props.onClick?.(event);
                                    },
                                })}
                            </>
                        );
                    } else {
                        const defaultTrigger = (
                            <MenuButton
                                ref={openMenuButtonRef}
                                disabled={disabled}
                                className={mergedButtonClass}
                                aria-label={t`More`}
                                onClick={onLiveMenuButtonClick}
                                {...restButtonProps}
                            >
                                {button}
                            </MenuButton>
                        );
                        trigger = tooltip ? (
                            <Tooltip content={tooltip} placement="top" {...tooltipProps}>
                                {defaultTrigger}
                            </Tooltip>
                        ) : (
                            defaultTrigger
                        );
                    }

                    const ctx: MoreActionMenuRenderContext = { open, close: dismiss };
                    return (
                        <>
                            <MenuOpenSync open={open} onChange={onMenuOpenChange} />
                            <KeepHeadlessMenuOpenWithSheet
                                sheetOpen={open}
                                menuOpen={menuOpen}
                                menuButtonRef={openMenuButtonRef}
                                reopeningRef={reopeningRef}
                                onSheetClose={closeSheet}
                            />
                            {trigger}
                            <BottomSheet open={open} onClose={dismiss} modal={false}>
                                <MenuItems static modal={false} className="contents">
                                    {toSheetContent(renderPanelChildren(children, ctx))}
                                </MenuItems>
                            </BottomSheet>
                        </>
                    );
                }}
            </Menu>
        </Root>
    );
}

export function MoreActionMenu({
    disabled,
    button,
    children,
    className,
    menuClassName,
    buttonClassName,
    touchTarget,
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

    if (useSheet) {
        return (
            <MobileSheetMoreActionMenu
                disabled={disabled}
                button={button}
                className={className}
                menuClassName={menuClassName}
                buttonClassName={buttonClassName}
                touchTarget={touchTarget}
                onTriggerClick={onTriggerClick}
                buttonProps={buttonProps}
                tooltip={tooltip}
                tooltipProps={tooltipProps}
                menuAs={menuAs}
                menuOnClick={menuOnClick}
                menuButton={menuButton}
                onMenuOpenChange={onMenuOpenChange}
            >
                {children}
            </MobileSheetMoreActionMenu>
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
        touchTargetClassName(touchTarget),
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
                        <DismissMenuOnOutsidePointer open={open} close={close} />
                        {resolvedMenuButton ? (
                            resolvedMenuButton
                        ) : tooltip ? (
                            <Tooltip content={tooltip} placement="top" {...tooltipProps}>
                                {trigger}
                            </Tooltip>
                        ) : (
                            trigger
                        )}
                        {desktopPanel}
                    </>
                );
            }}
        </Menu>
    );
}
