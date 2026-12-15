'use client';

import '#/Tooltip.css';

import { cn } from '@dimensiondev/utils/cn';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import { Trans } from '@lingui/react/macro';
import type { TippyProps } from '@tippyjs/react';
import {
    type CSSProperties,
    memo,
    type ReactElement,
    type ReactNode,
    useCallback,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { LazyTippy } from '#/LazyTippy.js';
import { tooltipFocusPlugin } from '#/tooltipFocusPlugin.js';

type TippyInstance = Parameters<NonNullable<TippyProps['onCreate']>>[0];

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

/** The default skin: hidden on touch/no-hover devices, dark rounded box, small wide-tracked text. */
const DEFAULT_BOX_CLASS = '[@media(hover:none)]:hidden !rounded-lg !text-xs !leading-6 tracking-wide';

/** Give the pointer room and a brief grace period to cross from a small trigger onto the toggle. */
const COLLAPSIBLE_INTERACTIVE_BORDER = 12;
const COLLAPSIBLE_HIDE_DELAY_MS = 100;

const appendToBody = () => document.body;

function getClampStyle(maxLines: number): CSSProperties {
    return {
        display: '-webkit-box',
        WebkitBoxOrient: 'vertical',
        WebkitLineClamp: maxLines,
        overflow: 'hidden',
    };
}

interface CollapsibleTooltipContentProps {
    content: ReactNode;
    maxLines: number;
    isMounted: boolean;
    onLayoutChange: () => void;
}

const CollapsibleTooltipContent = memo<CollapsibleTooltipContentProps>(function CollapsibleTooltipContent({
    content,
    maxLines,
    isMounted,
    onLayoutChange,
}) {
    const contentRef = useRef<HTMLDivElement>(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isOverflowing, setIsOverflowing] = useState(false);
    const clampStyle = useMemo(() => getClampStyle(maxLines), [maxLines]);

    useLayoutEffect(() => {
        const element = contentRef.current;
        // Wait until Tippy attaches the popper to the document; detached containers report 0 height.
        // Only measure while clamped so the toggle stays visible to collapse again once expanded.
        if (!isMounted || !element || isExpanded) return;

        const measure = () => setIsOverflowing(element.scrollHeight > element.clientHeight + 1);
        measure();

        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [content, isExpanded, isMounted, maxLines]);

    useLayoutEffect(() => {
        if (isMounted) onLayoutChange();
    }, [isExpanded, isMounted, isOverflowing, onLayoutChange]);

    return (
        <div className="flex flex-col text-left">
            <div
                ref={contentRef}
                className={cn(
                    '[overflow-wrap:anywhere]',
                    isExpanded ? 'max-h-[min(60vh,480px)] overflow-y-auto pr-1' : undefined,
                )}
                style={isExpanded ? undefined : clampStyle}
            >
                {content}
            </div>
            {isOverflowing || isExpanded ? (
                <button
                    type="button"
                    aria-expanded={isExpanded}
                    className="mt-1 inline-flex cursor-pointer self-start rounded-sm text-xs font-medium leading-5 text-current underline underline-offset-2 opacity-85 hover:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
                    onClick={(event) => {
                        event.stopPropagation();
                        setIsExpanded((value) => !value);
                    }}
                >
                    {isExpanded ? <Trans>View less</Trans> : <Trans>View more</Trans>}
                </button>
            ) : null}
        </div>
    );
});

interface CollapsibleTooltipProps extends Omit<TooltipProps, 'maxLines' | 'enableOnMobile'> {
    maxLines: number;
}

const CollapsibleTooltip = memo<CollapsibleTooltipProps>(function CollapsibleTooltip({
    children,
    content,
    maxLines,
    placement,
    withDelay,
    alwaysVisible,
    onCreate,
    onMount,
    onHidden,
    onDestroy,
    ...props
}) {
    const instanceRef = useRef<TippyInstance | null>(null);
    const [isMounted, setIsMounted] = useState(false);
    const [mountKey, setMountKey] = useState(0);

    const handleCreate = useCallback(
        (instance: TippyInstance) => {
            instanceRef.current = instance;
            onCreate?.(instance);
        },
        [onCreate],
    );

    const handleMount = useCallback(
        (instance: TippyInstance) => {
            instanceRef.current = instance;
            setIsMounted(true);
            onMount?.(instance);
        },
        [onMount],
    );

    const handleHidden = useCallback(
        (instance: TippyInstance) => {
            setIsMounted(false);
            setMountKey((count) => count + 1);
            onHidden?.(instance);
        },
        [onHidden],
    );

    const handleDestroy = useCallback(
        (instance: TippyInstance) => {
            if (instanceRef.current === instance) instanceRef.current = null;
            onDestroy?.(instance);
        },
        [onDestroy],
    );

    const handleLayoutChange = useCallback(() => {
        instanceRef.current?.popperInstance?.forceUpdate();
    }, []);

    // Include primitive content in the key so switching values resets expansion without collapsing
    // on unrelated parent re-renders that pass fresh JSX references.
    const resetKey =
        typeof content === 'string' || typeof content === 'number'
            ? `${mountKey}:${maxLines}:${content}`
            : `${mountKey}:${maxLines}`;

    return (
        <LazyTippy
            placement={placement}
            duration={0}
            delay={[withDelay ? 500 : 0, COLLAPSIBLE_HIDE_DELAY_MS]}
            interactive
            interactiveBorder={COLLAPSIBLE_INTERACTIVE_BORDER}
            appendTo={appendToBody}
            trigger="mouseenter"
            {...props}
            content={
                <CollapsibleTooltipContent
                    key={resetKey}
                    content={content}
                    maxLines={maxLines}
                    isMounted={isMounted}
                    onLayoutChange={handleLayoutChange}
                />
            }
            onCreate={handleCreate}
            onMount={handleMount}
            onHidden={handleHidden}
            onDestroy={handleDestroy}
            plugins={[...(props.plugins ?? []), tooltipFocusPlugin]}
            className={cn(alwaysVisible ? undefined : DEFAULT_BOX_CLASS, props.className)}
        >
            {children}
        </LazyTippy>
    );
});

export interface TooltipProps extends Omit<TippyProps, 'children'> {
    content: ReactNode;
    withDelay?: boolean;
    children: ReactElement;
    /**
     * Drop the built-in skin so the tooltip box is styled entirely by `className`.
     *
     * The default skin gates visibility behind `hidden … sm:block`, which never matches
     * inside a narrow (< 640px) embed such as the wallet iframe, and its `!rounded-lg
     * !text-xs !leading-6` rules are `!important` -- a caller cannot override them from
     * `className`, so opting out has to take the whole skin with it.
     *
     * Defaults to `false`, which renders exactly as before.
     */
    alwaysVisible?: boolean;
    /**
     * Keep the tooltip on touch devices instead of rendering `children` bare.
     *
     * Defaults to `false`, which preserves the mobile early return.
     */
    enableOnMobile?: boolean;
    /**
     * Clamp overflowing content to this many lines with a "View more" / "View less" toggle.
     * Enables interactive hover (with a short hide delay and body portal) so the pointer can
     * reach the toggle, and resets back to collapsed after the tooltip closes.
     */
    maxLines?: number;
}

export const Tooltip = memo<TooltipProps>(function Tooltip({
    children,
    content,
    placement = 'right',
    withDelay = false,
    alwaysVisible = false,
    enableOnMobile = false,
    maxLines,
    ...props
}) {
    // disable tooltips on mobile devices
    if (IS_MOBILE_DEVICE && !props.touch && !enableOnMobile) return children;
    if (!content) return children;

    if (maxLines !== undefined && maxLines > 0) {
        return (
            <CollapsibleTooltip
                content={content}
                maxLines={maxLines}
                placement={placement}
                withDelay={withDelay}
                alwaysVisible={alwaysVisible}
                {...props}
            >
                {children}
            </CollapsibleTooltip>
        );
    }

    return (
        <LazyTippy
            placement={placement}
            duration={0}
            delay={[withDelay ? 500 : 0, 0]}
            content={<span>{content}</span>}
            trigger="mouseenter"
            {...props}
            plugins={[...(props.plugins ?? []), tooltipFocusPlugin]}
            className={cn(alwaysVisible ? undefined : DEFAULT_BOX_CLASS, props.className)}
        >
            {children}
        </LazyTippy>
    );
});
