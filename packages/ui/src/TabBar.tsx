'use client';

import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import {
    type ComponentPropsWithoutRef,
    createContext,
    type ElementType,
    type FocusEvent,
    type KeyboardEvent,
    memo,
    type MouseEvent,
    type ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

/**
 * A tab bar with no panels: the strip of `role="tab"` buttons and its keyboard behaviour,
 * nothing else. Built for navigation bars, where the "panel" is a route or a rendered
 * list rather than a `role="tabpanel"` element, so there is no id/`aria-controls` wiring
 * and no content component.
 *
 * Selected state is published as `data-state="active" | "inactive"`, the same attribute
 * Radix Tabs writes, so `data-[state=active]:*` class strings carry over verbatim.
 *
 * No variants and no copy: every class comes from the call site.
 */
interface TabBarContextValue {
    value: string;
    onValueChange: (value: string) => void;
    /** True while a mounted item owns the current `value`; see {@link TabBarList}. */
    hasSelectedItem: boolean;
    /** Items announce themselves on mount so the bar knows whether `value` matches one. */
    registerItem: (value: string) => () => void;
}

const TabBarContext = createContext<TabBarContextValue | null>(null);

function useTabBarContext(component: string) {
    const context = useContext(TabBarContext);
    if (!context) throw new Error(`${component} must be used within a TabBar.`);
    return context;
}

export interface TabBarProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
    value: string;
    onValueChange: (value: string) => void;
}

export const TabBar = memo(function TabBar({ value, onValueChange, children, ...rest }: TabBarProps) {
    const [itemValues, setItemValues] = useState<readonly string[]>([]);

    const registerItem = useCallback((itemValue: string) => {
        setItemValues((previous) => [...previous, itemValue]);

        return () =>
            setItemValues((previous) => {
                // Drop one occurrence, not every match: two items may legitimately share a
                // value, and unmounting one must not deregister the other.
                const index = previous.indexOf(itemValue);
                return index === -1 ? previous : [...previous.slice(0, index), ...previous.slice(index + 1)];
            });
    }, []);

    const contextValue = useMemo(
        () => ({ value, onValueChange, hasSelectedItem: itemValues.includes(value), registerItem }),
        [value, onValueChange, itemValues, registerItem],
    );

    return (
        <TabBarContext.Provider value={contextValue}>
            <div {...rest}>{children}</div>
        </TabBarContext.Provider>
    );
});

type FocusIntent = 'prev' | 'next' | 'first' | 'last';

/**
 * Horizontal only, matching Radix Tabs' default orientation: Up/Down are left to the page
 * so a tab bar inside a scroller does not swallow them.
 */
const KEY_TO_FOCUS_INTENT: Record<string, FocusIntent | undefined> = {
    ArrowLeft: 'prev',
    ArrowRight: 'next',
    Home: 'first',
    PageUp: 'first',
    End: 'last',
    PageDown: 'last',
};

export interface TabBarListProps extends ComponentPropsWithoutRef<'div'> {
    /** Wrap around at both ends, as Radix's `TabsList` does. Defaults to true. */
    loop?: boolean;
}

/** Every tab in `list`, in DOM order, minus the disabled ones. */
function enabledTabsOf(list: HTMLElement): HTMLElement[] {
    return Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
        (tab) => !tab.hasAttribute('data-disabled'),
    );
}

export const TabBarList = memo(function TabBarList({
    loop = true,
    children,
    onKeyDown,
    onFocus,
    tabIndex,
    ...rest
}: TabBarListProps) {
    const { hasSelectedItem } = useTabBarContext('TabBarList');
    const listRef = useRef<HTMLDivElement>(null);

    const handleFocus = useCallback(
        (event: FocusEvent<HTMLDivElement>) => {
            onFocus?.(event);
            // Only when the list itself was tabbed into, not when focus bubbled up from a tab.
            if (event.defaultPrevented || event.target !== event.currentTarget) return;

            const list = listRef.current;
            if (list) enabledTabsOf(list)[0]?.focus();
        },
        [onFocus],
    );

    const handleKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            onKeyDown?.(event);
            if (event.defaultPrevented) return;
            if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

            const target = event.target as HTMLElement;
            if (target.getAttribute('role') !== 'tab') return;

            const intent = KEY_TO_FOCUS_INTENT[event.key];
            const list = listRef.current;
            if (!intent || !list) return;

            const tabs = enabledTabsOf(list);
            if (!tabs.length) return;

            event.preventDefault();

            if (intent === 'first') {
                tabs[0].focus();
                return;
            }
            if (intent === 'last') {
                tabs[tabs.length - 1].focus();
                return;
            }

            const step = intent === 'next' ? 1 : -1;
            const index = tabs.indexOf(target) + step;
            const next = loop ? tabs[(index + tabs.length) % tabs.length] : tabs[index];
            next?.focus();
        },
        [loop, onKeyDown],
    );

    return (
        <div
            role="tablist"
            aria-orientation="horizontal"
            {...rest}
            ref={listRef}
            // Radix's roving-focus fallback. Every item is `tabIndex={-1}` until one matches
            // `value`, so a bar whose value matches nothing -- a route the strip does not
            // list, say -- would otherwise be unreachable by keyboard. The list then takes
            // the tab stop itself and forwards focus to the first enabled tab.
            //
            // Items register in an effect, so the first render (server and hydration alike)
            // always sees an empty registry and puts the tab stop here; it moves onto the
            // selected item once the effects have run. Both passes agree, so there is no
            // hydration mismatch.
            tabIndex={tabIndex ?? (hasSelectedItem ? undefined : 0)}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
        >
            {children}
        </div>
    );
});

export type TabBarItemProps<E extends ElementType = 'button'> = {
    value: string;
    /**
     * Element to render as, replacing Radix's `asChild`. `as={Link}` puts `role="tab"` on
     * the `<a>`, exactly where `asChild` put it.
     */
    as?: E;
    disabled?: boolean;
    className?: string;
    children?: ReactNode;
    /** Runs when the selected tab is clicked again; defaults to scrolling its list to the top. */
    onReselect?: () => void;
} & Omit<ComponentPropsWithoutRef<E>, 'as' | 'value' | 'disabled' | 'className' | 'children'>;

export function TabBarItem<E extends ElementType = 'button'>({
    value,
    as,
    disabled,
    className,
    children,
    onReselect,
    ...rest
}: TabBarItemProps<E>) {
    const { value: selectedValue, onValueChange, registerItem } = useTabBarContext('TabBarItem');
    const Component = (as ?? 'button') as ElementType;
    const props = rest as ComponentPropsWithoutRef<'button'>;
    const selected = value === selectedValue;
    // Selection happens on mousedown, so by the click the tab always looks selected.
    const selectedOnMouseDownRef = useRef(false);

    // Lets `TabBarList` tell "no tab is selected" from "the selected tab is elsewhere".
    useEffect(() => registerItem(value), [registerItem, value]);

    return (
        <Component
            {...props}
            // `type` is meaningless on the anchor an `as={Link}` renders, so it is only
            // emitted for the default button. Radix's Slot forwarded it either way.
            type={as ? undefined : 'button'}
            role="tab"
            aria-selected={selected}
            data-state={selected ? 'active' : 'inactive'}
            data-disabled={disabled ? '' : undefined}
            // `disabled` is a button-only attribute; React would drop it on the anchor an
            // `as={Link}` renders and no styling or assistive tech would see the state, so
            // that case is published as `aria-disabled` and the handlers below bail out.
            disabled={as ? undefined : disabled}
            aria-disabled={as && disabled ? true : undefined}
            tabIndex={selected ? 0 : -1}
            className={cn(
                'focus-visible:ring-highlight outline-none focus-visible:ring-2',
                className,
            )}
            onMouseDown={(event: MouseEvent<HTMLElement>) => {
                props.onMouseDown?.(event as MouseEvent<HTMLButtonElement>);
                selectedOnMouseDownRef.current = selected;
                if (!disabled && event.button === 0 && !event.ctrlKey) onValueChange(value);
                else event.preventDefault();
            }}
            onClick={(event: MouseEvent<HTMLElement>) => {
                props.onClick?.(event as MouseEvent<HTMLButtonElement>);
                // `detail` is 0 for a keyboard-triggered click, which has no mousedown.
                const reselected = event.detail === 0 ? selected : selectedOnMouseDownRef.current;
                selectedOnMouseDownRef.current = false;
                if (reselected && !disabled) handleTabReselect(event, onReselect);
            }}
            onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
                props.onKeyDown?.(event as KeyboardEvent<HTMLButtonElement>);
                if (disabled || event.target !== event.currentTarget) return;
                if (event.key !== ' ' && event.key !== 'Enter') return;
                // A real button already turns Space/Enter into a click, so its default is
                // left alone. Anything `as` renders does not: an anchor scrolls the page on
                // Space and follows its href on Enter, while selection here runs through
                // `onValueChange`, so that default is swallowed.
                if (as) event.preventDefault();
                onValueChange(value);
            }}
            // Automatic activation: moving focus onto a tab selects it, matching Radix's
            // default `activationMode="automatic"`.
            onFocus={(event: FocusEvent<HTMLElement>) => {
                props.onFocus?.(event as FocusEvent<HTMLButtonElement>);
                if (!selected && !disabled) onValueChange(value);
            }}
        >
            {children}
        </Component>
    );
}
