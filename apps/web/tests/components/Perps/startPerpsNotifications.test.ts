// @vitest-environment jsdom

import type { OrderStatusResponse } from '@nktkas/hyperliquid/api/info';
import type {
    OrderUpdatesEvent,
    UserFillsEvent,
    UserNonFundingLedgerUpdatesEvent,
} from '@nktkas/hyperliquid/api/subscription';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startPerpsNotifications } from '#/components/Perps/startPerpsNotifications.js';

const mocks = vi.hoisted(() => ({
    callbacks: {} as {
        orders?: (event: OrderUpdatesEvent) => void;
        fills?: (event: UserFillsEvent) => void;
        ledger?: (event: UserNonFundingLedgerUpdatesEvent) => void;
    },
    socket: undefined as EventTarget | undefined,
    close: vi.fn(),
    unsubscribe: vi.fn(),
    orderStatus: vi.fn(),
    historicalOrders: vi.fn(),
    userFills: vi.fn(),
    userFillsByTime: vi.fn(),
    ledger: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    walletOpen: false,
    mutation: undefined as ((data: unknown) => void) | undefined,
    batch: undefined as ((data: unknown) => void) | undefined,
    unsubscribeBatches: vi.fn(),
    unsubscribeMutations: vi.fn(),
    closeWallet: vi.fn(),
}));

vi.mock('@nktkas/hyperliquid', () => ({
    WebSocketTransport: class {
        socket = (mocks.socket = new EventTarget());
        close = mocks.close;
    },
    HttpTransport: class {},
    InfoClient: class {
        orderStatus = mocks.orderStatus;
        historicalOrders = mocks.historicalOrders;
        userFills = mocks.userFills;
        userFillsByTime = mocks.userFillsByTime;
        userNonFundingLedgerUpdates = mocks.ledger;
    },
    SubscriptionClient: class {
        async orderUpdates(_params: unknown, callback: (event: OrderUpdatesEvent) => void) {
            mocks.callbacks.orders = callback;
            return { unsubscribe: mocks.unsubscribe };
        }
        async userFills(_params: unknown, callback: (event: UserFillsEvent) => void) {
            mocks.callbacks.fills = callback;
            return { unsubscribe: mocks.unsubscribe };
        }
        async userNonFundingLedgerUpdates(
            _params: unknown,
            callback: (event: UserNonFundingLedgerUpdatesEvent) => void,
        ) {
            mocks.callbacks.ledger = callback;
            return { unsubscribe: mocks.unsubscribe };
        }
    },
}));

vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueSuccessMessage: mocks.success,
    enqueueWarningMessage: mocks.warning,
    enqueueErrorMessage: mocks.error,
}));
vi.mock('#/libs/Logger.js', () => ({ logger: { error: vi.fn() } }));
vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: {
        getState: () => ({
            fireflyWalletIsOpen: mocks.walletOpen,
            subscribeToWalletEvents: (type: string, callback: (data: unknown) => void) => {
                if (type === 'PERPS_MUTATION_STARTED') {
                    mocks.batch = callback;
                    return mocks.unsubscribeBatches;
                }
                mocks.mutation = callback;
                return mocks.unsubscribeMutations;
            },
            updateFireflyWalletIsOpen: mocks.closeWallet,
        }),
    },
}));

const user = '0x1111111111111111111111111111111111111111';
const update: Extract<OrderStatusResponse, { status: 'order' }>['order'] = {
    order: {
        coin: 'BTC',
        oid: 1,
        side: 'B',
        sz: '0',
        origSz: '2',
        limitPx: '100',
        timestamp: 900,
        orderType: 'Limit',
        isTrigger: false,
        triggerPx: '0',
        triggerCondition: 'N/A',
        isPositionTpsl: false,
        reduceOnly: false,
        children: [],
        cloid: null,
        tif: 'Gtc',
    },
    status: 'filled',
    statusTimestamp: 1100,
};
const fill: UserFillsEvent['fills'][number] = {
    coin: 'BTC',
    oid: 1,
    side: 'B',
    px: '100',
    sz: '2',
    tid: 1,
    time: 1100,
    startPosition: '0',
    dir: 'Open Long',
    closedPnl: '0',
    hash: '0x0',
    crossed: false,
    fee: '0',
    feeToken: 'USDC',
    twapId: null,
};

function toStreamOrder(value: typeof update): OrderUpdatesEvent[number] {
    const { coin, side, limitPx, sz, oid, timestamp, origSz } = value.order;
    return { ...value, order: { coin, side, limitPx, sz, oid, timestamp, origSz } };
}

describe('global perpetual notifications', () => {
    let stop: (() => void) | undefined;

    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
        vi.setSystemTime(1000);
        localStorage.clear();
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
        mocks.callbacks = {};
        mocks.walletOpen = false;
        mocks.close.mockResolvedValue(undefined);
        mocks.unsubscribe.mockResolvedValue(undefined);
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: update });
        mocks.historicalOrders.mockResolvedValue([]);
        mocks.userFills.mockResolvedValue([]);
        mocks.userFillsByTime.mockResolvedValue([]);
        mocks.ledger.mockResolvedValue([]);
    });

    afterEach(() => {
        stop?.();
        vi.useRealTimers();
    });

    it('combines duplicate fill frames into one completed order toast outside the trading page', async () => {
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
        mocks.socket?.dispatchEvent(new Event('open'));
        mocks.historicalOrders.mockResolvedValue([update]);
        mocks.socket?.dispatchEvent(new Event('open'));
        await vi.advanceTimersByTimeAsync(4000);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('reports placement, partial execution and cancellation once for the same limit order', async () => {
        stop = startPerpsNotifications(user);
        const placed = {
            ...update,
            status: 'open' as const,
            order: { ...update.order, sz: '2', timestamp: 1100 },
        };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: placed });
        mocks.callbacks.orders?.([toStreamOrder(placed), toStreamOrder(placed)]);
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Limit order placed successfully');

        const partial = { ...placed, statusTimestamp: 1800, order: { ...placed.order, sz: '1' } };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: partial });
        mocks.callbacks.orders?.([toStreamOrder(partial)]);
        mocks.callbacks.fills?.({ user, fills: [{ ...fill, sz: '1', time: 1800 }] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.warning).toHaveBeenCalledExactlyOnceWith('Partially filled: 1/2 BTC');

        const canceled = { ...partial, status: 'canceled' as const, statusTimestamp: 2600 };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: canceled });
        mocks.callbacks.orders?.([toStreamOrder(canceled), toStreamOrder(canceled)]);
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success.mock.calls).toEqual([['Limit order placed successfully'], ['Order canceled']]);
        expect(mocks.error).not.toHaveBeenCalled();
    });

    it('reports a completed reduce-only closing order with the sell execution price', async () => {
        stop = startPerpsNotifications(user);
        const closed = { ...update, order: { ...update.order, side: 'A' as const, reduceOnly: true } };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: closed });
        mocks.callbacks.orders?.([toStreamOrder(closed)]);
        mocks.callbacks.fills?.({ user, fills: [{ ...fill, side: 'A', dir: 'Close Long' }] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Sell 2 BTC @ $100');
    });

    it('leaves insufficient margin rejection feedback to the submitting wallet', async () => {
        stop = startPerpsNotifications(user);
        const rejected = { ...update, status: 'perpMarginRejected' as const };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: rejected });
        mocks.callbacks.orders?.([toStreamOrder(rejected), toStreamOrder(rejected)]);
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.error).not.toHaveBeenCalled();
        expect(mocks.success).not.toHaveBeenCalled();
    });

    it('does not replay old fills when subscribing for the first time', async () => {
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, isSnapshot: true, fills: [{ ...fill, time: 900 }] });
        await vi.advanceTimersByTimeAsync(4000);
        expect(mocks.orderStatus).not.toHaveBeenCalled();
        expect(mocks.success).not.toHaveBeenCalled();
    });

    it.each(['place-order', 'market-close', 'limit-close', 'modify-order'])(
        'immediately confirms %s from its receipt and deduplicates the execution stream',
        async (operation) => {
            stop = startPerpsNotifications(user);
            await vi.advanceTimersByTimeAsync(0);
            mocks.mutation?.({
                type: 'PERPS_MUTATION_SETTLED',
                operation,
                status: 'success',
                address: user,
                orderNotifications: [
                    {
                        orderId: 1,
                        status: 'filled',
                        coin: 'BTC',
                        side: 'B',
                        amount: '2',
                        total: '2',
                        averagePrice: '100',
                    },
                ],
            });
            expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
            mocks.callbacks.fills?.({ user, fills: [fill] });
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
        },
    );

    it('does not replay an execution after disconnected acknowledgement or account listener restart', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status: 'success',
            address: user,
            orderNotifications: [{ orderId: 1, status: 'filled' }],
        });
        await vi.advanceTimersByTimeAsync(0);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order submitted.');
        stop();
        stop = startPerpsNotifications(user);
        mocks.historicalOrders.mockResolvedValue([update]);
        mocks.userFills.mockResolvedValue([fill]);
        mocks.socket?.dispatchEvent(new Event('open'));
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('keeps later execution notifications after a placement acknowledgement', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status: 'success',
            address: user,
            orderNotifications: [{ orderId: 1, status: 'open' }],
        });
        await vi.advanceTimersByTimeAsync(0);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success.mock.calls).toEqual([
            ['Limit order placed successfully'],
            ['Order Filled: Buy 2 BTC @ $100'],
        ]);
    });

    it('suppresses a late placement acknowledgement after the order already filled', async () => {
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status: 'success',
            address: user,
            orderNotifications: [{ orderId: 1, status: 'open' }],
        });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
    });

    it('confirms an operation without waiting for an active stream', async () => {
        stop = startPerpsNotifications(user);
        await vi.advanceTimersByTimeAsync(0);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'market-close',
            status: 'success',
            address: user,
            orderNotifications: [{ orderId: 1, status: 'filled' }],
        });
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Close order submitted.');
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('handles a TP/SL cancellation globally without closing the wallet or replaying its stream event', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'cancel-order',
            status: 'success',
            address: user,
            keepWalletOpen: true,
            orderNotifications: [{ orderId: 1, status: 'canceled' }],
        });
        const canceled = { ...update, status: 'canceled' as const };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: canceled });
        mocks.callbacks.orders?.([toStreamOrder(canceled)]);
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.closeWallet).not.toHaveBeenCalled();
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order canceled');
    });

    it('leaves a silent deposit (a wallet Transfer) to the wallet: no toast and the wallet stays open', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'deposit',
            status: 'success',
            address: user,
            keepWalletOpen: true,
            silent: true,
        });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.closeWallet).not.toHaveBeenCalled();
        expect(mocks.success).not.toHaveBeenCalled();
    });

    it('keeps margin feedback and ignores failed operations and another account acknowledgements', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({ type: 'PERPS_MUTATION_SETTLED', operation: 'add-margin', status: 'success' });
        mocks.mutation?.({ type: 'PERPS_MUTATION_SETTLED', operation: 'place-order', status: 'failed' });
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status: 'success',
            address: '0x2222222222222222222222222222222222222222',
            orderNotifications: [{ orderId: 1, status: 'filled' }],
        });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Margin added.');
        expect(mocks.error).not.toHaveBeenCalled();
    });

    it('claims every canceled order in a disconnected batch acknowledgement', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'cancel-all',
            status: 'success',
            address: user,
            orderNotifications: [
                { orderId: 1, status: 'canceled' },
                { orderId: 2, status: 'canceled' },
            ],
        });
        const canceled = { ...update, status: 'canceled' as const };
        const second = { ...canceled, order: { ...canceled.order, oid: 2 } };
        mocks.orderStatus.mockImplementation(async ({ oid }: { oid: number }) => ({
            status: 'order',
            order: oid === 1 ? canceled : second,
        }));
        mocks.callbacks.orders?.([toStreamOrder(canceled), toStreamOrder(second)]);
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Orders canceled.');
    });

    it.each(['cancel-order', 'cancel-all'] as const)(
        'silences delayed TP/SL child cancellations after %s and after reconnect',
        async (operation) => {
            stop = startPerpsNotifications(user);
            const orders = [1, 2, 3, 4].map((oid) => ({
                ...update,
                status: 'canceled' as const,
                order: { ...update.order, oid },
            }));
            mocks.orderStatus.mockImplementation(async ({ oid }: { oid: number }) => ({
                status: 'order',
                order: orders[oid - 1],
            }));
            mocks.batch?.({
                type: 'PERPS_MUTATION_STARTED',
                requestId: 'parent-cancel',
                address: user,
                operation,
                coins: ['BTC'],
            });
            mocks.callbacks.orders?.([toStreamOrder(orders[0]), toStreamOrder(orders[1])]);
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).not.toHaveBeenCalled();
            mocks.mutation?.({
                type: 'PERPS_MUTATION_SETTLED',
                requestId: 'parent-cancel',
                address: user,
                operation,
                status: 'success',
                orderNotifications: [{ orderId: 1, status: 'canceled', childOrderIds: [2, 3] }],
            });
            mocks.callbacks.orders?.([toStreamOrder(orders[2])]);
            await vi.advanceTimersByTimeAsync(65000);
            mocks.historicalOrders.mockResolvedValue(orders.slice(0, 3));
            mocks.socket?.dispatchEvent(new Event('open'));
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).toHaveBeenCalledExactlyOnceWith(
                operation === 'cancel-all' ? 'Orders canceled.' : 'Order canceled',
            );
            expect(JSON.parse(localStorage.getItem(`perps-notifications:${user}`)!)).toEqual([
                '1:canceled',
                '2:canceled',
                '3:canceled',
            ]);
            mocks.callbacks.orders?.([toStreamOrder(orders[3])]);
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).toHaveBeenCalledTimes(2);
            expect(mocks.success).toHaveBeenLastCalledWith('Order canceled');
        },
    );

    it.each(['cancel-all', 'close-all'] as const)(
        'groups %s even when stream events arrive before a delayed acknowledgement',
        async (operation) => {
            stop = startPerpsNotifications(user);
            const status = operation === 'cancel-all' ? 'canceled' : 'filled';
            const orders: (typeof update)[] = Array.from({ length: 7 }, (_, index) => ({
                ...update,
                status,
                order: { ...update.order, oid: index + 1 },
            }));
            mocks.orderStatus.mockImplementation(async ({ oid }: { oid: number }) => ({
                status: 'order',
                order: orders[oid - 1],
            }));
            mocks.batch?.({
                type: 'PERPS_MUTATION_STARTED',
                requestId: 'batch-1',
                address: user,
                operation,
                coins: ['BTC'],
            });
            mocks.callbacks.orders?.(orders.map(toStreamOrder));
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).not.toHaveBeenCalled();
            mocks.mutation?.({
                type: 'PERPS_MUTATION_SETTLED',
                requestId: 'batch-1',
                address: user,
                operation,
                status: 'success',
                orderNotifications: orders.map(({ order }) => ({ orderId: order.oid, status })),
            });
            await vi.advanceTimersByTimeAsync(10000);
            expect(mocks.success).toHaveBeenCalledExactlyOnceWith(
                operation === 'cancel-all' ? 'Orders canceled.' : 'Close orders submitted.',
            );
        },
    );

    it('releases unrelated orders and preserves abnormal cancellations after a successful batch', async () => {
        stop = startPerpsNotifications(user);
        const canceled = { ...update, status: 'canceled' as const };
        const abnormal = { ...update, status: 'marginCanceled' as const, order: { ...update.order, oid: 2 } };
        mocks.orderStatus.mockImplementation(async ({ oid }: { oid: number }) => ({
            status: 'order',
            order: oid === 1 ? canceled : abnormal,
        }));
        mocks.batch?.({
            type: 'PERPS_MUTATION_STARTED',
            requestId: 'batch-1',
            address: user,
            operation: 'cancel-all',
            coins: ['BTC'],
        });
        mocks.callbacks.orders?.([toStreamOrder(canceled), toStreamOrder(abnormal)]);
        await vi.advanceTimersByTimeAsync(750);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            requestId: 'batch-1',
            address: user,
            operation: 'cancel-all',
            status: 'success',
            orderNotifications: [{ orderId: 1, status: 'canceled' }],
        });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Orders canceled.');
        expect(mocks.error).toHaveBeenCalledExactlyOnceWith('Order failed: Insufficient margin.', { noReport: true });
    });

    it.each(['failed', 'cancelled', 'timeout'])(
        'releases buffered results when a batch is %s without reporting complete success',
        async (status) => {
            stop = startPerpsNotifications(user);
            mocks.batch?.({
                type: 'PERPS_MUTATION_STARTED',
                requestId: 'batch-1',
                address: user,
                operation: 'close-all',
                coins: ['BTC'],
            });
            mocks.callbacks.fills?.({ user, fills: [fill] });
            await vi.advanceTimersByTimeAsync(750);
            expect(mocks.success).not.toHaveBeenCalled();
            if (status !== 'timeout')
                mocks.mutation?.({
                    type: 'PERPS_MUTATION_SETTLED',
                    requestId: 'batch-1',
                    address: user,
                    operation: 'close-all',
                    status,
                    partial: true,
                });
            await vi.advanceTimersByTimeAsync(65000);
            expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
        },
    );

    it('keeps another account and other markets independent of a pending batch', async () => {
        stop = startPerpsNotifications(user);
        mocks.batch?.({
            type: 'PERPS_MUTATION_STARTED',
            requestId: 'foreign',
            address: '0x2222222222222222222222222222222222222222',
            operation: 'close-all',
            coins: ['BTC'],
        });
        mocks.batch?.({
            type: 'PERPS_MUTATION_STARTED',
            requestId: 'eth',
            address: user,
            operation: 'close-all',
            coins: ['ETH'],
        });
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
    });

    it.each([false, true])('silences TP/SL cleanup with the closing fill delayed: %s', async (delayed) => {
        stop = startPerpsNotifications(user);
        const closeFill = { ...fill, side: 'A' as const, startPosition: '2', dir: 'Close Long' };
        const closed = { ...update, order: { ...update.order, side: 'A' as const, reduceOnly: true } };
        const tpsl = [2, 3].map((oid) => ({
            ...update,
            status: 'reduceOnlyCanceled' as const,
            order: {
                ...update.order,
                oid,
                side: 'A' as const,
                reduceOnly: true,
                isTrigger: true,
                isPositionTpsl: true,
            },
        }));
        mocks.orderStatus.mockImplementation(async ({ oid }: { oid: number }) => ({
            status: 'order',
            order: oid === 1 ? closed : tpsl[oid - 2],
        }));
        mocks.userFillsByTime.mockResolvedValue([closeFill]);
        if (!delayed) mocks.callbacks.fills?.({ user, fills: [closeFill] });
        mocks.callbacks.orders?.(tpsl.map(toStreamOrder));
        await vi.advanceTimersByTimeAsync(10000);
        expect(mocks.warning).not.toHaveBeenCalled();
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Sell 2 BTC @ $100');
    });

    it('discards hidden acknowledgements when the account listener stops', async () => {
        stop = startPerpsNotifications(user);
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
        await vi.advanceTimersByTimeAsync(0);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status: 'success',
            address: user,
            orderNotifications: [{ orderId: 1, status: 'filled' }],
        });
        stop();
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).not.toHaveBeenCalled();
        expect(mocks.unsubscribeMutations).toHaveBeenCalledTimes(1);
    });

    it('delivers one batch summary when returning from a hidden tab', async () => {
        stop = startPerpsNotifications(user);
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            address: user,
            operation: 'cancel-all',
            status: 'success',
            orderNotifications: [
                { orderId: 1, status: 'canceled' },
                { orderId: 2, status: 'canceled' },
            ],
        });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).not.toHaveBeenCalled();
        const orders = [1, 2].map((oid) => ({
            ...update,
            status: 'canceled' as const,
            order: { ...update.order, oid },
        }));
        mocks.historicalOrders.mockResolvedValue(orders);
        mocks.orderStatus.mockImplementation(async ({ oid }: { oid: number }) => ({
            status: 'order',
            order: orders[oid - 1],
        }));
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
        document.dispatchEvent(new Event('visibilitychange'));
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Orders canceled.');
    });

    it('summarizes partial batch failure without closing the wallet or replaying successful orders', async () => {
        stop = startPerpsNotifications(user);
        mocks.batch?.({
            type: 'PERPS_MUTATION_STARTED',
            requestId: 'partial',
            address: user,
            operation: 'close-all',
            coins: ['BTC'],
        });
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            requestId: 'partial',
            address: user,
            operation: 'close-all',
            status: 'failed',
            partial: true,
            failedCount: 2,
            message: 'Insufficient liquidity.',
            orderNotifications: [{ orderId: 1, status: 'filled' }],
        });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).not.toHaveBeenCalled();
        expect(mocks.warning).toHaveBeenCalledExactlyOnceWith(
            'Batch partially completed: 1 succeeded, 2 failed. Insufficient liquidity.',
        );
        expect(mocks.closeWallet).not.toHaveBeenCalled();
    });

    it('confirms submission without claiming an execution that has no order ID yet', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status: 'success',
            requestId: 'submission',
        });
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order submitted.');
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success.mock.calls).toEqual([['Order submitted.'], ['Order Filled: Buy 2 BTC @ $100']]);
    });

    it.each(['place-order', 'market-close', 'limit-close', 'modify-order'])(
        'associates an early execution stream with the pending %s operation',
        async (operation) => {
            stop = startPerpsNotifications(user);
            mocks.batch?.({
                type: 'PERPS_MUTATION_STARTED',
                requestId: 'single',
                address: user,
                operation,
                coins: ['BTC'],
            });
            mocks.callbacks.fills?.({ user, fills: [fill] });
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).not.toHaveBeenCalled();
            mocks.mutation?.({
                type: 'PERPS_MUTATION_SETTLED',
                requestId: 'single',
                address: user,
                operation,
                status: 'success',
                orderNotifications: [
                    {
                        orderId: 1,
                        status: 'filled',
                        coin: 'BTC',
                        side: 'B',
                        amount: '2',
                        total: '2',
                        averagePrice: '100',
                    },
                ],
            });
            expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).toHaveBeenCalledTimes(1);
        },
    );

    it('does not lose another order on the same market while an operation is pending', async () => {
        stop = startPerpsNotifications(user);
        mocks.batch?.({
            type: 'PERPS_MUTATION_STARTED',
            requestId: 'single',
            address: user,
            operation: 'place-order',
            coins: ['BTC'],
        });
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            requestId: 'single',
            address: user,
            operation: 'place-order',
            status: 'success',
            orderNotifications: [{ orderId: 2, status: 'open' }],
        });
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Limit order placed successfully');
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success.mock.calls).toEqual([
            ['Limit order placed successfully'],
            ['Order Filled: Buy 2 BTC @ $100'],
        ]);
    });

    it('only buffers the targeted order when canceling a single order', async () => {
        stop = startPerpsNotifications(user);
        mocks.batch?.({
            type: 'PERPS_MUTATION_STARTED',
            requestId: 'single',
            address: user,
            operation: 'cancel-order',
            coins: ['BTC'],
            orderIds: [2],
        });
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
    });

    it('confirms a modification once and silences cancellation of the replaced order', async () => {
        stop = startPerpsNotifications(user);
        mocks.batch?.({
            type: 'PERPS_MUTATION_STARTED',
            requestId: 'modify',
            address: user,
            operation: 'modify-order',
            coins: ['BTC'],
        });
        const canceled = { ...update, status: 'canceled' as const };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: canceled });
        mocks.callbacks.orders?.([toStreamOrder(canceled)]);
        await vi.advanceTimersByTimeAsync(750);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            requestId: 'modify',
            address: user,
            operation: 'modify-order',
            status: 'success',
            orderId: '1',
            orderNotifications: [{ orderId: 2, status: 'open' }],
        });
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order update submitted.');
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('keeps new partial fills and completion after a placement receipt while ignoring replays', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            address: user,
            operation: 'place-order',
            status: 'success',
            orderNotifications: [{ orderId: 1, status: 'open' }],
        });
        const partial = { ...update, status: 'open' as const, order: { ...update.order, sz: '1' } };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: partial });
        mocks.callbacks.fills?.({ user, fills: [{ ...fill, sz: '1' }] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.warning).toHaveBeenCalledExactlyOnceWith('Partially filled: 1/2 BTC');
        mocks.callbacks.fills?.({ user, fills: [{ ...fill, sz: '1' }] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.warning).toHaveBeenCalledTimes(1);
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: update });
        mocks.callbacks.fills?.({ user, fills: [{ ...fill, tid: 2, sz: '1' }] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success.mock.calls).toEqual([
            ['Limit order placed successfully'],
            ['Order Filled: Buy 2 BTC @ $100'],
        ]);
    });

    it('uses actual receipt execution size for a partially executed IOC and does not replay it', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            address: user,
            operation: 'market-close',
            status: 'success',
            orderNotifications: [
                {
                    orderId: 1,
                    status: 'filled',
                    coin: 'xyz:XYZ100',
                    side: 'A',
                    amount: '1',
                    total: '2',
                    averagePrice: '100',
                },
            ],
        });
        expect(mocks.warning).toHaveBeenCalledExactlyOnceWith('Partially filled: 1/2 XYZ100');
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).not.toHaveBeenCalled();
        expect(mocks.warning).toHaveBeenCalledTimes(1);
    });

    it('recovers events missed during disconnection from REST history', async () => {
        stop = startPerpsNotifications(user);
        mocks.historicalOrders.mockResolvedValue([update]);
        mocks.userFills.mockResolvedValue([fill]);
        mocks.socket?.dispatchEvent(new Event('open'));
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order Filled: Buy 2 BTC @ $100');
    });

    it('reconciles again when the socket reconnects during an unfinished history request', async () => {
        let resolve: (value: (typeof update)[]) => void = () => {};
        mocks.historicalOrders.mockReturnValueOnce(
            new Promise<(typeof update)[]>((done) => {
                resolve = done;
            }),
        );
        stop = startPerpsNotifications(user);
        mocks.socket?.dispatchEvent(new Event('open'));
        mocks.socket?.dispatchEvent(new Event('open'));
        mocks.historicalOrders.mockResolvedValue([update]);
        mocks.userFills.mockResolvedValue([fill]);
        resolve([]);
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.historicalOrders).toHaveBeenCalledTimes(2);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('shows liquidation once even with a wallet overlay and repeated ledger snapshots', async () => {
        stop = startPerpsNotifications(user);
        mocks.walletOpen = true;
        const ledger: UserNonFundingLedgerUpdatesEvent = {
            user,
            nonFundingLedgerUpdates: [
                {
                    time: 1100,
                    hash: '0x0',
                    delta: {
                        type: 'liquidation',
                        liquidatedNtlPos: '200',
                        accountValue: '10',
                        leverageType: 'Cross',
                        liquidatedPositions: [{ coin: 'BTC', szi: '2' }],
                    },
                },
            ],
        };
        mocks.callbacks.ledger?.(ledger);
        mocks.callbacks.ledger?.(ledger);
        await vi.advanceTimersByTimeAsync(0);
        expect(mocks.error).toHaveBeenCalledExactlyOnceWith('Positions liquidated: BTC (Cross).', { noReport: true });
    });

    it('does not show a toast from a stopped account or a foreign address', async () => {
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user: '0x222', fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.orderStatus).not.toHaveBeenCalled();
        const oldCallback = mocks.callbacks.fills;
        stop();
        oldCallback?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(4000);
        expect(mocks.success).not.toHaveBeenCalled();
        expect(mocks.close).toHaveBeenCalled();
    });

    it('does not deliver a response that finishes after account cleanup', async () => {
        let resolve: (value: OrderStatusResponse) => void = () => {};
        mocks.orderStatus.mockReturnValue(
            new Promise<OrderStatusResponse>((done) => {
                resolve = done;
            }),
        );
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        stop();
        resolve({ status: 'order', order: update });
        await vi.advanceTimersByTimeAsync(0);
        expect(mocks.success).not.toHaveBeenCalled();
    });

    it('retries failed status lookups and keeps the original event', async () => {
        mocks.orderStatus.mockRejectedValueOnce(new Error('offline'));
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(3000);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('shares notification claims across listeners using browser storage', async () => {
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        stop();
        vi.setSystemTime(1000);
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('waits until the tab is visible before showing missed events', async () => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).not.toHaveBeenCalled();
        mocks.historicalOrders.mockResolvedValue([update]);
        mocks.userFills.mockResolvedValue([fill]);
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
        document.dispatchEvent(new Event('visibilitychange'));
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledTimes(1);
    });

    it('backs off when a fill order is not indexed yet and stops retrying unknown orders', async () => {
        mocks.orderStatus.mockResolvedValue({ status: 'unknownOid' });
        stop = startPerpsNotifications(user);
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(20000);
        expect(mocks.orderStatus).toHaveBeenCalledTimes(3);
        expect(mocks.success).not.toHaveBeenCalled();
    });
});
