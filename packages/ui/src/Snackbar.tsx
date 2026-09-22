'use client';

import CloseIcon from '@dimensiondev/assets/close.svg';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Transition } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import {
    createContext,
    forwardRef,
    type HTMLAttributes,
    type ReactNode,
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

export function SnackbarProvider({ autoHideDuration, children, containerClassName, maxSnack }: SnackbarProviderProps) {
    const [items, setItems] = useState<SnackbarItem[]>([]);
    const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const pausedTimers = useRef<Record<string, { remainingTime: number; startTime: number }>>({});

    // Keep a ref in sync with items so callbacks don't need items in their dependency arrays.
    // Assigning directly in the render body (not in useEffect) ensures the ref is always
    // current before any event handler fires.
    const itemsRef = useRef<SnackbarItem[]>(items);
    itemsRef.current = items;

    const closeSnackbar = useCallback((id?: string) => {
        const targetId = id || (itemsRef.current.length > 0 ? itemsRef.current[0].id : null);

        if (!targetId) return;

        // Mark the snackbar as closing to trigger the fade animation
        setItems((prev) => prev.map((s) => (s.id === targetId ? { ...s, isClosing: true } : s)));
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

    return (
        <SnackbarContext.Provider value={snackbarContent}>
            {children}
            <div
                data-snackbar-container
                className={classNames('fixed right-4 top-4 z-50 flex flex-col gap-2', containerClassName)}
            >
                {items.map((snack, index) => (
                    <Transition
                        key={snack.id}
                        show={!snack.isClosing}
                        enter="transition ease-out duration-300"
                        enterFrom="translate-x-full opacity-0"
                        enterTo="translate-x-0 opacity-100"
                        leave="transition ease-in duration-200"
                        leaveFrom="translate-x-0 opacity-100"
                        leaveTo="translate-x-full opacity-0"
                        afterLeave={() => handleSnackbarLeave(snack.id)}
                    >
                        <div
                            className="transition-all duration-300 ease-out"
                            style={{
                                transitionDelay: snack.isMoving ? `${index * 75}ms` : '0ms',
                            }}
                            onTransitionEnd={(e) => {
                                // Only handle the transform transition end for slide animations
                                if (e.propertyName === 'transform' && snack.isMoving) {
                                    handleSlideAnimationEnd();
                                }
                            }}
                        >
                            {snack.isCustom ? (
                                <div
                                    onMouseEnter={() => pauseTimer(snack.id)}
                                    onMouseLeave={() => resumeTimer(snack.id)}
                                >
                                    {snack.message}
                                </div>
                            ) : (
                                <SnackbarContent
                                    variant={snack.variant}
                                    onClose={() => closeSnackbar(snack.id)}
                                    onMouseEnter={() => pauseTimer(snack.id)}
                                    onMouseLeave={() => resumeTimer(snack.id)}
                                >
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

const variantClasses: Record<SnackbarVariant, string> = {
    default: 'bg-gray-600 text-white',
    success: 'bg-success text-white shadow-lg',
    error: 'bg-commonDanger text-white',
    warning: 'bg-commonWarn text-white',
    info: 'bg-blue-500 text-white',
};

function VariantIcon({ variant }: { variant: SnackbarVariant }) {
    const common = 'size-6';
    switch (variant) {
        case 'success':
            return (
                <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path
                        fillRule="evenodd"
                        d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        case 'error':
            return (
                <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path
                        fillRule="evenodd"
                        d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm-1.72 6.97a.75.75 0 1 0-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06L12 13.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L13.06 12l1.72-1.72a.75.75 0 1 0-1.06-1.06L12 10.94l-1.72-1.72Z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        case 'warning':
            return (
                <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path
                        fillRule="evenodd"
                        d="M9.401 1.503c1.155-2.002 4.043-2.002 5.197 0l7.355 12.748c1.154 2.001-.29 4.499-2.598 4.499H4.645c-2.309 0-3.752-2.498-2.598-4.499L9.4 1.503ZM12 8.25a.75.75 0 0 1 .75.75v3.75a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
                        clipRule="evenodd"
                    />
                </svg>
            );
        case 'info':
        case 'default':
        default:
            return (
                <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path
                        fillRule="evenodd"
                        d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm8.706-1.442c1.146-.573 2.437.463 2.126 1.706l-.709 2.836.042-.02a.75.75 0 0 1 .67 1.34l-.04.022c-1.147.573-2.438-.463-2.127-1.706l.71-2.836-.042.02a.75.75 0 1 1-.671-1.34l.041-.022ZM12 9a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
                        clipRule="evenodd"
                    />
                </svg>
            );
    }
}

export const SnackbarContent = forwardRef<
    HTMLDivElement,
    HTMLAttributes<HTMLDivElement> & {
        children: SnackbarMessage;
        variant?: SnackbarVariant;
        onClose?: () => void;
        onMouseEnter?: () => void;
        onMouseLeave?: () => void;
    }
>(function SnackbarContent(
    { children, variant = 'default', onClose, onMouseEnter, onMouseLeave, className, ...props },
    ref,
) {
    const { t } = useLingui();

    return (
        <div
            ref={ref}
            className={classNames(
                'relative flex min-w-[300px] max-w-[560px] items-center justify-between rounded-lg px-4 py-3 text-sm shadow-lg',
                variantClasses[variant],
                className,
            )}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            {...props}
        >
            <div className="flex flex-1 items-center gap-3">
                <div className="flex size-6 items-center justify-center rounded-full">
                    <VariantIcon variant={variant} />
                </div>
                <div className="flex-1">{children}</div>
            </div>
            {onClose ? (
                <IconButton
                    className="hover:bg-snackbarCloseHover ml-4 p-2"
                    size={16}
                    onClick={onClose}
                    tooltip={<Trans>Close</Trans>}
                    aria-label={t`Close`}
                >
                    <CloseIcon width={16} height={16} className="!text-white" />
                </IconButton>
            ) : null}
        </div>
    );
});

SnackbarContent.displayName = 'SnackbarContent';
