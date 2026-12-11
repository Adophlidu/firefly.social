'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { Transition } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import {
    createContext,
    type HTMLAttributes,
    memo,
    type ReactNode,
    type Ref,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
} from 'react';

type SnackbarVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export type SnackbarKey = string;

export type SnackbarMessage = ReactNode;

export type OptionsObject = Omit<SnackbarItem, 'id' | 'message'>;

interface SnackbarItem {
    id: string;
    message: SnackbarMessage;
    key?: SnackbarKey;
    preventDuplicate?: boolean;
    action?: (key: SnackbarKey) => ReactNode;
    content?: (key: SnackbarKey, message?: SnackbarMessage) => ReactNode;
    variant?: SnackbarVariant;
    persist?: boolean;
    duration?: number;
    anchorOrigin?: {
        vertical: 'top' | 'bottom';
        horizontal: 'left' | 'center' | 'right';
    };
    autoHide?: boolean;
    isClosing?: boolean;
    isMoving?: boolean;
    isCustom?: boolean;
}

interface SnackbarContextType {
    enqueueSnackbar: (message: SnackbarMessage, options?: OptionsObject) => string;
    closeSnackbar: (id?: string) => void;
    closeAllSnackbars: () => void;
}

const SnackbarContext = createContext<SnackbarContextType | null>(null);

export const useSnackbar = (): SnackbarContextType => {
    const ctx = useContext(SnackbarContext);
    if (!ctx) throw new Error('useSnackbar must be used within SnackbarProvider');
    return ctx;
};

export interface SnackbarProviderProps {
    /**
     * How many snackbars may be on screen at once. Enqueueing past the limit starts
     * closing the oldest ones that are not already leaving. Omit for no limit.
     */
    maxSnack?: number;
    /**
     * Where the stack sits, 16px from the edges. `center` spans the width between the two
     * gutters. A bottom stack grows upwards, the newest card nearest the edge.
     */
    anchorOrigin: {
        vertical: 'top' | 'bottom';
        horizontal: 'left' | 'center' | 'right';
    };
    autoHideDuration: number;
    classes: Record<string, string | undefined>;
    children: ReactNode;
    /** Extra classes merged into the snackbar container, for consumers that need another position or stacking order. */
    containerClassName?: string;
}

const ANCHOR_VERTICAL_CLASS = { top: 'top-4', bottom: 'bottom-4' } as const;
const ANCHOR_HORIZONTAL_CLASS = { left: 'left-4', center: 'inset-x-4', right: 'right-4' } as const;

export function SnackbarProvider({
    anchorOrigin,
    autoHideDuration,
    children,
    containerClassName,
    maxSnack,
}: SnackbarProviderProps) {
    const [items, setItems] = useState<SnackbarItem[]>([]);
    const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const pausedTimers = useRef<Record<string, { remainingTime: number; startTime: number }>>({});
    // Hover and keyboard focus each hold the timer (WCAG 2.2.1); it resumes once both let go.
    const holds = useRef<Record<string, Set<'hover' | 'focus'>>>({});

    // Keep a ref in sync with items so callbacks don't need items in their dependency arrays.
    // Assigning directly in the render body (not in useEffect) ensures the ref is always
    // current before any event handler fires.
    const itemsRef = useRef<SnackbarItem[]>(items);
    itemsRef.current = items;

    const closeSnackbar = useCallback((id?: string) => {
        const targetId = id || (itemsRef.current.length > 0 ? itemsRef.current[0].id : null);

        if (!targetId) return;

        // Mark the snackbar as closing to trigger the fade animation. Callers pass either the
        // generated id or the `key` they enqueued with (closeSnackbar({ key }) in apps/web).
        setItems((prev) => prev.map((s) => (s.id === targetId || s.key === targetId ? { ...s, isClosing: true } : s)));
    }, []);

    const closeAllSnackbars = useCallback(() => {
        // Mark every snackbar as closing so they all play the fade animation
        setItems((prev) => prev.map((s) => ({ ...s, isClosing: true })));
    }, []);

    const handleSnackbarLeave = useCallback((id: string) => {
        // After the closing animation, trigger the slide animation for remaining items
        setItems((prev) => {
            const filtered = prev.filter((s) => s.id !== id);
            // Mark remaining items as moving to trigger slide animation
            return filtered.map((s) => ({ ...s, isMoving: true }));
        });

        // Clear timer if it exists
        if (timers.current[id]) {
            clearTimeout(timers.current[id]);
            delete timers.current[id];
        }
        delete holds.current[id];
        delete pausedTimers.current[id];
    }, []);

    const handleSlideAnimationEnd = useCallback(() => {
        // Clear moving state after slide animation completes
        setItems((prev) => prev.map((s) => ({ ...s, isMoving: false })));
    }, []);

    const pauseTimer = useCallback((id: string) => {
        if (timers.current[id]) {
            clearTimeout(timers.current[id]);
            delete timers.current[id];

            // Store the remaining time and start time for resuming
            const now = Date.now();
            const elapsed = now - (pausedTimers.current[id]?.startTime || now);
            const remainingTime = Math.max(0, (itemsRef.current.find((s) => s.id === id)?.duration || 0) - elapsed);

            pausedTimers.current[id] = {
                remainingTime,
                startTime: now,
            };
        }
    }, []);

    const resumeTimer = useCallback(
        (id: string) => {
            const pausedTimer = pausedTimers.current[id];
            if (pausedTimer && pausedTimer.remainingTime > 0) {
                timers.current[id] = setTimeout(() => closeSnackbar(id), pausedTimer.remainingTime);
                // Reset startTime so the next pauseTimer call can compute elapsed correctly.
                // Do NOT delete — without a startTime, elapsed would compute as 0 and
                // remainingTime would reset to the full original duration.
                pausedTimers.current[id] = { remainingTime: pausedTimer.remainingTime, startTime: Date.now() };
            }
        },
        [closeSnackbar],
    );

    const holdTimer = useCallback(
        (id: string, reason: 'hover' | 'focus') => {
            const set = (holds.current[id] ??= new Set());
            if (set.has(reason)) return;
            set.add(reason);
            if (set.size === 1) pauseTimer(id);
        },
        [pauseTimer],
    );

    const releaseTimer = useCallback(
        (id: string, reason: 'hover' | 'focus') => {
            const set = holds.current[id];
            if (!set?.delete(reason)) return;
            if (set.size === 0) resumeTimer(id);
        },
        [resumeTimer],
    );

    const enqueueSnackbar = useCallback(
        (message: SnackbarMessage, options: OptionsObject = {}) => {
            if (options.preventDuplicate && options.key) {
                const existing = itemsRef.current.find((item) => item.key === options.key);
                if (existing) {
                    // If a snackbar with the same key already exists, update it
                    setItems((prev) =>
                        prev.map((item) =>
                            item.key === options.key
                                ? { ...item, message: options.content?.(item.id, message) || message }
                                : item,
                        ),
                    );
                    return existing.id;
                }
            }

            const id = crypto.randomUUID();
            const isCustom = typeof options.content === 'function';
            const snackbar: SnackbarItem = {
                id,
                isCustom,
                key: options.key,
                message: isCustom ? options.content?.(id, message) : message,
                variant: options.variant || 'default',
                duration: options.duration ?? autoHideDuration ?? 10000,
                autoHide: options.autoHide ?? true,
                isClosing: false,
                isMoving: false,
            };
            setItems((prev) => {
                const next = [...prev, snackbar];
                if (maxSnack === undefined) return next;

                // Over the limit, start closing from the front — `items` is oldest-first.
                // Items already fading out do not occupy a slot and are left alone, so a
                // burst of enqueues cannot re-close the same card twice.
                let excess = next.filter((item) => !item.isClosing).length - maxSnack;
                if (excess <= 0) return next;

                return next.map((item) => {
                    if (excess <= 0 || item.isClosing) return item;
                    excess -= 1;
                    return { ...item, isClosing: true };
                });
            });

            if (snackbar.duration !== null && snackbar.duration !== undefined && snackbar.autoHide) {
                timers.current[id] = setTimeout(() => closeSnackbar(id), snackbar.duration);
                // Store the start time for pause/resume functionality
                pausedTimers.current[id] = {
                    remainingTime: snackbar.duration,
                    startTime: Date.now(),
                };
            }

            return id;
        },
        [autoHideDuration, closeSnackbar, maxSnack],
    );

    const snackbarContent = useMemo(() => {
        return {
            enqueueSnackbar,
            closeSnackbar,
            closeAllSnackbars,
        };
    }, [enqueueSnackbar, closeSnackbar, closeAllSnackbars]);

    // A bottom stack slides up from the edge; a top one keeps sliding in from the right.
    const slide =
        anchorOrigin.vertical === 'bottom'
            ? { hidden: 'translate-y-full opacity-0', shown: 'translate-y-0 opacity-100' }
            : { hidden: 'translate-x-full opacity-0', shown: 'translate-x-0 opacity-100' };

    return (
        <SnackbarContext.Provider value={snackbarContent}>
            {children}
            {/* Mounted before any toast so screen readers announce each one as it is added (WCAG 4.1.3). */}
            <div
                data-snackbar-container
                role="status"
                aria-live="polite"
                className={cn(
                    'fixed z-50 flex flex-col gap-2',
                    ANCHOR_VERTICAL_CLASS[anchorOrigin.vertical],
                    ANCHOR_HORIZONTAL_CLASS[anchorOrigin.horizontal],
                    containerClassName,
                )}
            >
                {items.map((snack, index) => (
                    <Transition
                        key={snack.id}
                        show={!snack.isClosing}
                        enter="transition ease-out duration-300"
                        enterFrom={slide.hidden}
                        enterTo={slide.shown}
                        leave="transition ease-in duration-200"
                        leaveFrom={slide.shown}
                        leaveTo={slide.hidden}
                        afterLeave={() => handleSnackbarLeave(snack.id)}
                    >
                        <div
                            className="min-w-0 max-w-full transition-all duration-300 ease-out"
                            style={{
                                transitionDelay: snack.isMoving ? `${index * 75}ms` : '0ms',
                            }}
                            onTransitionEnd={(e) => {
                                // Only handle the transform transition end for slide animations
                                if (e.propertyName === 'transform' && snack.isMoving) {
                                    handleSlideAnimationEnd();
                                }
                            }}
                            onMouseEnter={() => holdTimer(snack.id, 'hover')}
                            onMouseLeave={() => releaseTimer(snack.id, 'hover')}
                            onFocus={() => holdTimer(snack.id, 'focus')}
                            onBlur={(e) => {
                                // Moving focus between the toast's own buttons keeps it held.
                                if (e.currentTarget.contains(e.relatedTarget)) return;
                                releaseTimer(snack.id, 'focus');
                            }}
                        >
                            {snack.isCustom ? (
                                snack.message
                            ) : (
                                <SnackbarContent variant={snack.variant} onClose={() => closeSnackbar(snack.id)}>
                                    {snack.message}
                                </SnackbarContent>
                            )}
                        </div>
                    </Transition>
                ))}
            </div>
        </SnackbarContext.Provider>
    );
}

/** The one neutral surface every toast sits on; the variant shows only through its icon. See /ui/guidelines/snackbar. */
export const SNACKBAR_SURFACE_CLASS = 'border-line bg-primaryBottom text-main rounded-2xl border';

/** Outline pill for a toast's trailing action, such as Open link or Undo. */
export const SNACKBAR_ACTION_CLASS =
    'border-line text-main hover:bg-lightBg active:bg-lightBg h-7 shrink-0 rounded-full border px-3 text-xs font-bold';

function VariantIcon({ variant }: { variant: SnackbarVariant }) {
    const common = 'size-5';
    switch (variant) {
        case 'success':
            return <CheckCircleIcon className={common} />;
        case 'error':
            // Errors keep the danger tint so they still stand out on the neutral surface.
            return <CloseCircleIcon className={cn(common, 'text-danger')} />;
        case 'warning':
            return <AlertCircleIcon className={common} />;
        case 'info':
        case 'default':
        default:
            return <InfoCircleIcon className={common} />;
    }
}

export const SnackbarContent = memo(function SnackbarContent({
    children,
    variant = 'default',
    description,
    action,
    icon,
    onClose,
    onMouseEnter,
    onMouseLeave,
    className,
    ref,
    ...props
}: HTMLAttributes<HTMLDivElement> & {
    ref?: Ref<HTMLDivElement>;
    children: SnackbarMessage;
    variant?: SnackbarVariant;
    /** A second, regular-weight line under the message. */
    description?: ReactNode;
    /** A trailing control, such as an Undo button. */
    action?: ReactNode;
    /** Replaces the variant icon, for example with a spinner while something is pending. */
    icon?: ReactNode;
    onClose?: () => void;
    onMouseEnter?: () => void;
    onMouseLeave?: () => void;
}) {
    const { t } = useLingui();

    return (
        <div
            ref={ref}
            className={cn(
                'relative flex min-w-[300px] max-w-[560px] items-center justify-between gap-3 p-4 text-sm',
                SNACKBAR_SURFACE_CLASS,
                className,
            )}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            {...props}
        >
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex size-5 shrink-0 items-center justify-center">
                    {icon ?? <VariantIcon variant={variant} />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1 break-words [overflow-wrap:anywhere]">
                    <div className="font-medium">{children}</div>
                    {description ? <div className="text-second">{description}</div> : null}
                </div>
            </div>
            {action ? <div className="shrink-0">{action}</div> : null}
            {onClose ? (
                <IconButton
                    icon={CloseIcon}
                    label={t`Close`}
                    size="sm"
                    className="text-second hover:text-main -mr-1"
                    onClick={onClose}
                />
            ) : null}
        </div>
    );
});

SnackbarContent.displayName = 'SnackbarContent';
