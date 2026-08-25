'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import pulseCss from '#/ToolCallCard.module.css';
import css from '#/ToolResultPanel.module.css';
import { ToolResultWrapModes } from '#/ToolResultWrapModes.js';

const OVERFLOW_SLACK_PX = 1;

interface ToolResultPanelProps {
    icon: ReactNode;
    title: ReactNode;
    reason?: ReactNode;
    /** One-line content starts collapsed; click the toolbar to expand. */
    canCollapse?: boolean;
    /** Pulse the title while a call is still in flight. */
    running?: boolean;
    /** Extra header chrome on the right, inside the toggle hit target (`+N/−N`). */
    trailing?: ReactNode;
    footer?: ReactNode;
    /** Tighter vertical rhythm and an 8rem body cap (bash stacks). */
    compact?: boolean;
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
 * height does not jump.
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
    className,
    children,
}: ToolResultPanelProps) {
    const { t } = useLingui();
    const [wrap, setWrap] = useState(true);
    const [expanded, setExpanded] = useState(!canCollapse);
    const showBody = !canCollapse || expanded;

    const titleBlock = (
        <span className={css.headerCopy}>
            <span className={css.titleLead}>
                {canCollapse ? (
                    <LeadCaret expanded={expanded}>{icon}</LeadCaret>
                ) : (
                    <span className={css.leadIcon}>{icon}</span>
                )}
                <span className={css.title}>{title}</span>
            </span>
            {reason ? <span className={css.reason}>{reason}</span> : null}
        </span>
    );

    return (
        <div
            className={classNames(
                css.terminal,
                compact ? css.compact : undefined,
                canCollapse ? css.resultCollapsible : undefined,
                showBody ? undefined : css.resultCollapsed,
                className,
            )}
            data-state={running ? 'running' : undefined}
        >
            <div className={classNames(css.header, css.fileHeader)}>
                {canCollapse ? (
                    <button
                        type="button"
                        className={classNames(css.headerToggle, running ? pulseCss.pulse : undefined)}
                        aria-expanded={expanded}
                        aria-label={expanded ? t`Collapse` : t`Expand`}
                        onClick={() => setExpanded((current) => !current)}
                    >
                        {titleBlock}
                        {trailing}
                    </button>
                ) : (
                    <>
                        <div className={classNames(css.headerMain, running ? pulseCss.pulse : undefined)}>
                            {titleBlock}
                        </div>
                        {trailing ? <div className={css.headerTools}>{trailing}</div> : null}
                    </>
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
    children,
}: {
    wrap: boolean;
    children: ReactNode;
}) {
    const { t } = useLingui();
    const scrollerRef = useRef<HTMLPreElement>(null);
    const expandedRef = useRef(false);
    const [expanded, setExpanded] = useState(false);
    const [canExpand, setCanExpand] = useState(false);

    expandedRef.current = expanded;

    useLayoutEffect(() => {
        const scroller = scrollerRef.current;
        if (!scroller) return;

        const update = () => {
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
    }, [children, wrap]);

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
