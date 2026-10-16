'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react';

import pulseCss from '#/ToolCallCard.module.css';
import css from '#/ToolResultPanel.module.css';
import { ToolResultWrapModes } from '#/ToolResultWrapModes.js';

const OVERFLOW_SLACK_PX = 1;
const NEAR_BOTTOM_PX = 32;

interface ToolResultPanelProps {
    icon: ReactNode;
    title: ReactNode;
    reason?: ReactNode;
    /** One-line content starts collapsed; click the toolbar to expand. Ignored while `running`. */
    canCollapse?: boolean;
    /** Pulse the title while a call is still in flight. Keeps the body open so new lines can append. */
    running?: boolean;
    /** Extra header chrome after the title, inside the toggle hit target (`+N/−N`). */
    trailing?: ReactNode;
    footer?: ReactNode;
    /** Tighter vertical rhythm and an 8rem body cap (bash stacks). */
    compact?: boolean;
    /** Failed tool rows paint the reason in the error color. */
    reasonTone?: 'danger';
    className?: string;
    children: (wrap: boolean) => ReactNode;
}

function LeadCaret({ expanded, children }: { expanded: boolean; children: ReactNode }) {
    return (
        <span className={css.iconSlot}>
            <span className={css.leadIcon}>{children}</span>
            <ChevronRightIcon
                className={classNames(css.expandCaret, expanded ? css.expandCaretExpanded : undefined)}
                width={14}
                height={14}
                aria-hidden
            />
        </span>
    );
}

/**
 * Shared chrome for bash / code tool results: title toolbar, wrap menu, and a
 * collapsible body. The body starts at half of `--body-cap`; hover shows a
 * bottom fade and down arrow, and a click grows it to twice the cap (or the
 * content height when shorter). Hover swaps the lead icon for a caret; the
 * whole toolbar toggles. Wrap stays in layout when collapsed so the bar
 * height does not jump. While `running`, collapse is disabled so the body
 * stays visible as output appends, and the title pulses.
 */
export const ToolResultPanel = memo(function ToolResultPanel({
    icon,
    title,
    reason,
    canCollapse = false,
    running = false,
    trailing,
    footer,
    compact = false,
    reasonTone,
    className,
    children,
}: ToolResultPanelProps) {
    const { t } = useLingui();
    const [wrap, setWrap] = useState(true);
    const [expanded, setExpanded] = useState(!canCollapse);
    const collapsible = canCollapse && !running;
    const showBody = !collapsible || expanded;

    const titleBlock = (
        <span className={css.headerCopy}>
            <span className={css.titleLead}>
                {collapsible ? (
                    <LeadCaret expanded={expanded}>{icon}</LeadCaret>
                ) : (
                    <span className={css.leadIcon}>{icon}</span>
                )}
                <span className={css.title}>{title}</span>
            </span>
            {trailing ? <span className={css.headerTools}>{trailing}</span> : null}
            {reason ? (
                <span className={classNames(css.reason, reasonTone === 'danger' ? css.reasonDanger : undefined)}>
                    {reason}
                </span>
            ) : null}
        </span>
    );

    return (
        <div
            className={classNames(
                css.terminal,
                compact ? css.compact : undefined,
                collapsible ? css.resultCollapsible : undefined,
                showBody ? undefined : css.resultCollapsed,
                className,
            )}
            data-state={running ? 'running' : undefined}
        >
            <div className={classNames(css.header, css.fileHeader)}>
                {collapsible ? (
                    <button
                        type="button"
                        className={classNames(css.headerToggle, running ? pulseCss.pulse : undefined)}
                        aria-expanded={expanded}
                        aria-label={expanded ? t`Collapse` : t`Expand`}
                        onClick={() => setExpanded((current) => !current)}
                    >
                        {titleBlock}
                    </button>
                ) : (
                    <div className={classNames(css.headerMain, running ? pulseCss.pulse : undefined)}>{titleBlock}</div>
                )}
                <span className={classNames(css.wrapSlot, showBody ? undefined : css.wrapSlotHidden)}>
                    <ToolResultWrapModes wrap={wrap} onWrapChange={setWrap} />
                </span>
            </div>
            {showBody ? children(wrap) : null}
            {showBody ? footer : null}
        </div>
    );
});

export const ToolResultPanelBody = memo(function ToolResultPanelBody({
    wrap,
    follow = false,
    children,
}: {
    wrap: boolean;
    /** Pin to the newest line while the tool body is still growing. */
    follow?: boolean;
    children: ReactNode;
}) {
    const { t } = useLingui();
    const scrollerRef = useRef<HTMLPreElement>(null);
    const expandedRef = useRef(false);
    const pinRef = useRef(true);
    const [expanded, setExpanded] = useState(false);
    const [canExpand, setCanExpand] = useState(false);

    expandedRef.current = expanded;

    const handleScroll = useCallback(() => {
        const scroller = scrollerRef.current;
        if (!scroller) return;
        pinRef.current = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= NEAR_BOTTOM_PX;
    }, []);

    useLayoutEffect(() => {
        if (follow) pinRef.current = true;
    }, [follow]);

    useLayoutEffect(() => {
        const scroller = scrollerRef.current;
        if (!scroller) return;

        const update = () => {
            if (follow && pinRef.current) scroller.scrollTop = scroller.scrollHeight;
            if (expandedRef.current) return;
            setCanExpand(scroller.scrollHeight > scroller.clientHeight + OVERFLOW_SLACK_PX);
        };

        update();

        const mutations = new MutationObserver(update);
        mutations.observe(scroller, { childList: true, subtree: true, characterData: true });
        if (typeof ResizeObserver === 'undefined') {
            return () => mutations.disconnect();
        }

        const observer = new ResizeObserver(update);
        observer.observe(scroller);
        return () => {
            observer.disconnect();
            mutations.disconnect();
        };
    }, [children, wrap, follow]);

    return (
        <div className={css.bodyFrame}>
            <pre
                ref={scrollerRef}
                className={classNames(
                    css.body,
                    css.diffBody,
                    wrap ? css.diffWrap : css.diffNoWrap,
                    expanded ? css.bodyExpanded : undefined,
                )}
                onScroll={follow ? handleScroll : undefined}
            >
                {children}
            </pre>
            {canExpand && !expanded ? (
                <button
                    type="button"
                    className={css.expandHint}
                    aria-expanded={false}
                    aria-label={t`Expand`}
                    onClick={() => setExpanded(true)}
                >
                    <span className={css.expandHintFade} aria-hidden />
                    <ChevronDownIcon className={css.expandHintCaret} width={16} height={16} aria-hidden />
                </button>
            ) : null}
        </div>
    );
});
