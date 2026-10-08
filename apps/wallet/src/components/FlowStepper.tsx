import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode } from 'react';

export interface FlowStepperStep {
    key: string;
    label: ReactNode;
    /**
     * Rendered inside the node once the step has a chosen value (token logo, network
     * logo, or the truncated-address pill of the recipient step). Falls back to
     * `icon` while empty.
     */
    content?: ReactNode;
    /** Placeholder glyph for steps without chosen content. */
    icon?: ReactNode;
}

/**
 * Horizontal step indicator of the Send wizard (Figma 2977:3087): completed nodes
 * show the chosen token/network mark, the current node is filled, future nodes are
 * muted, and connector lines darken per completed step. Completed nodes are buttons
 * so the user can jump back. Reads the ui-v2 tokens — mount it inside a `.ui-v2`
 * scope.
 */
export const FlowStepper = memo(function FlowStepper({
    steps,
    currentIndex,
    onStepClick,
    className,
}: {
    steps: FlowStepperStep[];
    currentIndex: number;
    onStepClick?: (index: number) => void;
    className?: string;
}) {
    return (
        <div className={classNames('flex w-full items-start', className)}>
            {steps.map((step, index) => {
                const isDone = index < currentIndex;
                const isCurrent = index === currentIndex;
                const canJumpBack = isDone && Boolean(onStepClick);
                return (
                    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5" key={step.key}>
                        <div className="flex w-full items-center">
                            <span
                                aria-hidden
                                className={classNames(
                                    'h-px flex-1 rounded-full',
                                    index > 0 && index - 1 < currentIndex
                                        ? 'bg-ui-v2-surface-neutral'
                                        : 'bg-ui-v2-border-subtle',
                                    // The first step's leading line and the last step's
                                    // trailing line keep the node column centered.
                                    index === 0 ? 'invisible' : null,
                                )}
                            />
                            <button
                                type="button"
                                disabled={!canJumpBack}
                                onClick={() => {
                                    if (canJumpBack) onStepClick?.(index);
                                }}
                                className={classNames(
                                    'mx-1 flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-1 duration-100',
                                    isDone || isCurrent
                                        ? 'bg-ui-v2-surface-neutral text-ui-v2-text-inverse'
                                        : 'bg-ui-v2-surface-elevated text-ui-v2-text-tertiary',
                                    canJumpBack ? 'cursor-pointer active:scale-95' : 'cursor-default',
                                )}
                            >
                                {isDone && step.content ? step.content : step.icon}
                            </button>
                            <span
                                aria-hidden
                                className={classNames(
                                    'h-px flex-1 rounded-full',
                                    isDone ? 'bg-ui-v2-surface-neutral' : 'bg-ui-v2-border-subtle',
                                    index === steps.length - 1 ? 'invisible' : null,
                                )}
                            />
                        </div>
                        <span
                            className={classNames(
                                'max-w-full truncate text-[11px] leading-3',
                                isDone ? 'font-medium text-ui-v2-text-primary' : 'text-ui-v2-text-tertiary',
                            )}
                        >
                            {step.label}
                        </span>
                    </div>
                );
            })}
        </div>
    );
});
