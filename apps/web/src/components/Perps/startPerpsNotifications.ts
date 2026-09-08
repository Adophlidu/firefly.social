import { decodePerpsMutationSettled } from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';
import {
    HttpTransport,
    InfoClient,
    type ISubscription,
    SubscriptionClient,
    WebSocketTransport,
} from '@nktkas/hyperliquid';
import type { UserNonFundingLedgerUpdatesResponse } from '@nktkas/hyperliquid/api/info';

import { getPerpsMutationSuccessMessage } from '#/components/Perps/getPerpsMutationSuccessMessage.js';
import { getPerpsNotificationMessage } from '#/components/Perps/getPerpsNotificationMessage.js';
import {
    arePerpsNotificationsActive,
    setPerpsNotificationsActive,
} from '#/components/Perps/perpsNotificationSession.js';
import { PerpsNotificationState } from '#/components/Perps/PerpsNotificationState.js';
import { enqueueErrorMessage, enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { logger } from '#/libs/Logger.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const NOTIFICATION_DELAY = 750;
const RETRY_DELAY = 3000;

export function startPerpsNotifications(user: `0x${string}`) {
    const startedAt = Date.now();
    const state = new PerpsNotificationState(startedAt, user);
    // The account stream outlives market pages and never subscribes to market data.
    const transport = new WebSocketTransport();
    const subscriptions = new SubscriptionClient({ transport });
    const info = new InfoClient({ transport: new HttpTransport() });
    const abort = new AbortController();
    const handles = new Set<ISubscription>();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const pending = new Set<number>();
    const missingOrders = new Map<number, number>();
    const seen = new Set<string>();
    let disposed = false;
    let flushTimer: ReturnType<typeof setTimeout> | undefined;
    let flushing = false;
    let reconciling = false;
    let reconcileAgain = false;
    let orderSubscriptionReady = false;

    const schedule = (callback: () => void, delay: number) => {
        const timer = setTimeout(() => {
            timers.delete(timer);
            if (!disposed) callback();
        }, delay);
        timers.add(timer);
        return timer;
    };

    const show = async (key: string | string[], variant: 'success' | 'warning' | 'error', message: string) => {
        const requestedKeys = typeof key === 'string' ? [key] : key;
        const deliver = () => {
            if (disposed || document.visibilityState !== 'visible') return;
            const isSeen = (key: string, keys: Set<string>) => {
                if (keys.has(key)) return true;
                // A late placement acknowledgement must not follow a terminal notification.
                if (key.endsWith(':open')) {
                    const oid = key.split(':')[0];
                    return keys.has(`${oid}:filled`) || keys.has(`${oid}:canceled`);
                }
                return false;
            };
            let unclaimed = requestedKeys.filter((key) => !isSeen(key, seen));
            if (!unclaimed.length) return;
            const storageKey = `perps-notifications:${user.toLowerCase()}`;
            try {
                const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
                const keys = Array.isArray(stored)
                    ? stored.filter((value): value is string => typeof value === 'string')
                    : [];
                const storedKeys = new Set(keys);
                unclaimed = unclaimed.filter((key) => !isSeen(key, storedKeys));
                if (!unclaimed.length) return;
                localStorage.setItem(storageKey, JSON.stringify([...keys, ...unclaimed].slice(-2000)));
            } catch {
                // In-memory deduplication still works when storage is unavailable.
            }

            unclaimed.forEach((key) => seen.add(key));

            while (seen.size > 2000) seen.delete(seen.values().next().value!);

            if (variant === 'error') enqueueErrorMessage(message, { noReport: true });
            else if (variant === 'warning') enqueueWarningMessage(message);
            else enqueueSuccessMessage(message);
        };
        // Serialize storage claims across tabs so one event produces one toast.
        if (navigator.locks) await navigator.locks.request(`perps-notifications:${user.toLowerCase()}`, deliver);
        else deliver();
    };

    const unsubscribeMutations = useGlobalState.getState().subscribeToWalletEvents('PERPS_MUTATION_SETTLED', (data) => {
        const decoded = decodePerpsMutationSettled(data);
        if (!decoded.ok || disposed) return;
        const result = decoded.value;
        if (result.address && result.address.toLowerCase() !== user.toLowerCase()) return;
        const message = getPerpsMutationSuccessMessage(result);
        if (!message) return;
        if (!result.keepWalletOpen) useGlobalState.getState().updateFireflyWalletIsOpen(false);

        const keys = result.orderNotifications?.map(({ orderId, status }) => `${orderId}:${status}`) ?? [];
        if (!keys.length && result.operation === 'cancel-order' && result.orderId) {
            keys.push(`${result.orderId}:canceled`);
        }
        if (keys.length) {
            const fallback = () => {
                void show(keys, 'success', message).catch((error) =>
                    logger.error('Failed to show perpetual order acknowledgement', error),
                );
            };
            // Give the stream time to enrich the order. The fallback claims the exact same keys,
            // including when a disconnected stream later recovers its history.
            if (arePerpsNotificationsActive(user)) schedule(fallback, 4000);
            else fallback();
            return;
        }
        // An acknowledgement without an order ID cannot safely claim a result. Wait for
        // the account event (or reconnect reconciliation) instead of duplicating it later.
        if (
            [
                'place-order',
                'market-close',
                'limit-close',
                'close-all',
                'cancel-order',
                'cancel-all',
                'modify-order',
            ].includes(result.operation)
        )
            return;
        enqueueSuccessMessage(message);
    });

    const flush = async () => {
        flushTimer = undefined;
        if (flushing || disposed) return;
        flushing = true;
        const batch = [...pending].slice(0, 5);
        batch.forEach((oid) => pending.delete(oid));
        await Promise.all(
            batch.map(async (oid) => {
                try {
                    const result = await info.orderStatus({ user, oid }, abort.signal);
                    if (disposed) return;
                    if (result.status === 'order') state.updateOrder(result.order);
                    let notification = state.getNotification(oid);
                    if (notification?.status === 'filled' && !notification.averagePrice && result.status === 'order') {
                        // The initial fills snapshot may not include the beginning of a long-lived order.
                        const fills = await info.userFillsByTime(
                            {
                                user,
                                startTime: result.order.order.timestamp,
                                aggregateByTime: false,
                            },
                            abort.signal,
                        );
                        if (disposed) return;
                        state.updateFills(fills);
                        notification = state.getNotification(oid);
                    }
                    if (!notification) {
                        if (result.status === 'unknownOid') {
                            const attempts = (missingOrders.get(oid) ?? 0) + 1;
                            if (attempts < 3) {
                                missingOrders.set(oid, attempts);
                                pending.add(oid);
                            } else missingOrders.delete(oid);
                        }
                        return;
                    }
                    missingOrders.delete(oid);
                    const { variant, message } = getPerpsNotificationMessage(notification);
                    await show(notification.key, variant, message);
                } catch (error) {
                    if (disposed) return;
                    pending.add(oid);
                    logger.error('Failed to reconcile perpetual order notification', error);
                }
            }),
        );
        flushing = false;
        if (pending.size && !disposed && !flushTimer) flushTimer = schedule(() => void flush(), RETRY_DELAY);
    };

    const queue = (oid: number) => {
        pending.add(oid);
        if (!flushTimer && !flushing) flushTimer = schedule(() => void flush(), NOTIFICATION_DELAY);
    };

    const handleLedger = (updates: UserNonFundingLedgerUpdatesResponse) => {
        for (const { delta, time, hash } of updates) {
            if (time < startedAt || delta.type !== 'liquidation') continue;
            const coins = delta.liquidatedPositions.map(({ coin }) => coin).join(', ');
            const margin = delta.leverageType === 'Cross' ? t`Cross` : t`Isolated`;
            void show(`liquidation:${time}:${hash}`, 'error', t`Positions liquidated: ${coins} (${margin}).`).catch(
                (error) => logger.error('Failed to show liquidation notification', error),
            );
        }
    };

    const reconcile = async () => {
        if (disposed) return;
        if (reconciling) {
            reconcileAgain = true;
            return;
        }
        reconciling = true;

        try {
            const [orders, fills, ledger] = await Promise.all([
                info.historicalOrders({ user }, abort.signal),
                info.userFills({ user, aggregateByTime: false }, abort.signal),
                info.userNonFundingLedgerUpdates({ user, startTime: startedAt }, abort.signal),
            ]);
            if (disposed) return;
            state.updateFills(fills).forEach(queue);

            for (const update of orders) {
                const oid = state.updateOrder(update);
                if (oid !== undefined) queue(oid);
            }

            handleLedger(ledger);
        } catch (error) {
            if (!disposed) {
                logger.error('Failed to reconcile perpetual notifications', error);
                schedule(() => void reconcile(), RETRY_DELAY);
            }
        } finally {
            reconciling = false;
            if (reconcileAgain && !disposed) {
                reconcileAgain = false;
                void reconcile();
            }
        }
    };

    const subscribe = (factory: () => Promise<ISubscription>, onReady?: () => void) => {
        void factory()
            .then((handle) => {
                if (disposed) void handle.unsubscribe().catch(() => {});
                else {
                    handles.add(handle);
                    onReady?.();
                }
            })
            .catch((error) => {
                if (disposed) return;
                logger.error('Failed to subscribe to perpetual notifications', error);
                schedule(() => subscribe(factory, onReady), RETRY_DELAY);
            });
    };

    subscribe(
        () =>
            subscriptions.orderUpdates({ user }, (updates) => {
                if (disposed) return;

                for (const update of updates) {
                    const oid = state.updateOrder(update);
                    if (oid !== undefined) queue(oid);
                }
            }),
        () => {
            orderSubscriptionReady = true;
            setPerpsNotificationsActive(user, transport.socket.readyState === WebSocket.OPEN);
        },
    );
    subscribe(() =>
        subscriptions.userFills({ user, aggregateByTime: false }, (event) => {
            if (disposed || event.user.toLowerCase() !== user.toLowerCase()) return;
            // Snapshot fills before this session seed averages; newer fills recover missed events.
            state.updateFills(event.fills).forEach(queue);
        }),
    );
    subscribe(() =>
        subscriptions.userNonFundingLedgerUpdates({ user }, (event) => {
            if (!disposed && event.user.toLowerCase() === user.toLowerCase())
                handleLedger(event.nonFundingLedgerUpdates);
        }),
    );

    const onOpen = () => {
        setPerpsNotificationsActive(user, orderSubscriptionReady);
        void reconcile();
    };
    const onClose = () => setPerpsNotificationsActive(user, false);
    const onVisible = () => {
        if (document.visibilityState === 'visible') void reconcile();
    };
    transport.socket.addEventListener('open', onOpen);
    transport.socket.addEventListener('close', onClose);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
        disposed = true;
        unsubscribeMutations();
        abort.abort();
        setPerpsNotificationsActive(user, false);
        timers.forEach(clearTimeout);
        transport.socket.removeEventListener('open', onOpen);
        transport.socket.removeEventListener('close', onClose);
        document.removeEventListener('visibilitychange', onVisible);
        handles.forEach((handle) => void handle.unsubscribe().catch(() => {}));
        void transport.close().catch((error) => logger.error('Failed to close perpetual notifications', error));
    };
}
