// @vitest-environment jsdom

import type { OrderStatusResponse } from '@nktkas/hyperliquid/api/info';
import type {
    OrderUpdatesEvent,
    UserFillsEvent,
    UserNonFundingLedgerUpdatesEvent,
} from '@nktkas/hyperliquid/api/subscription';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    arePerpsNotificationsActive,
    setPerpsNotificationsActive,
} from '#/components/Perps/perpsNotificationSession.js';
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
            subscribeToWalletEvents: (_type: string, callback: (data: unknown) => void) => {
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
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order filled: Buy 2 BTC @ $100');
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
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Limit order placed successfully: BTC');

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
        expect(mocks.success.mock.calls).toEqual([['Limit order placed successfully: BTC'], ['Order canceled: BTC']]);
        expect(mocks.error).not.toHaveBeenCalled();
    });

    it('reports a completed reduce-only closing order with the sell execution price', async () => {
        stop = startPerpsNotifications(user);
        const closed = { ...update, order: { ...update.order, side: 'A' as const, reduceOnly: true } };
        mocks.orderStatus.mockResolvedValue({ status: 'order', order: closed });
        mocks.callbacks.orders?.([toStreamOrder(closed)]);
        mocks.callbacks.fills?.({ user, fills: [{ ...fill, side: 'A', dir: 'Close Long' }] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order filled: Sell 2 BTC @ $100');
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

    it.each(['place-order', 'market-close', 'limit-close', 'close-all', 'modify-order'])(
        'uses one stream notification when %s also acknowledges the same execution',
        async (operation) => {
            stop = startPerpsNotifications(user);
            await vi.advanceTimersByTimeAsync(0);
            setPerpsNotificationsActive(user, true);
            mocks.mutation?.({
                type: 'PERPS_MUTATION_SETTLED',
                operation,
                status: 'success',
                address: user,
                orderNotifications: [{ orderId: 1, status: 'filled' }],
            });
            expect(mocks.success).not.toHaveBeenCalled();
            mocks.callbacks.fills?.({ user, fills: [fill] });
            await vi.advanceTimersByTimeAsync(5000);
            expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order filled: Buy 2 BTC @ $100');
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
        expect(mocks.success.mock.calls).toEqual([['Order submitted.'], ['Order filled: Buy 2 BTC @ $100']]);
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
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order filled: Buy 2 BTC @ $100');
    });

    it('falls back once if an apparently active stream never delivers the execution', async () => {
        stop = startPerpsNotifications(user);
        await vi.advanceTimersByTimeAsync(0);
        setPerpsNotificationsActive(user, true);
        mocks.mutation?.({
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'market-close',
            status: 'success',
            address: user,
            orderNotifications: [{ orderId: 1, status: 'filled' }],
        });
        await vi.advanceTimersByTimeAsync(4000);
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
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order canceled.');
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

    it('cancels pending acknowledgement fallbacks when the account listener stops', async () => {
        stop = startPerpsNotifications(user);
        await vi.advanceTimersByTimeAsync(0);
        setPerpsNotificationsActive(user, true);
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

    it('waits for an identifiable order result rather than displaying an uncorrelated acknowledgement', async () => {
        stop = startPerpsNotifications(user);
        mocks.mutation?.({ type: 'PERPS_MUTATION_SETTLED', operation: 'place-order', status: 'success' });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.success).not.toHaveBeenCalled();
        mocks.callbacks.fills?.({ user, fills: [fill] });
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order filled: Buy 2 BTC @ $100');
    });

    it('recovers events missed during disconnection from REST history', async () => {
        stop = startPerpsNotifications(user);
        mocks.historicalOrders.mockResolvedValue([update]);
        mocks.userFills.mockResolvedValue([fill]);
        mocks.socket?.dispatchEvent(new Event('open'));
        await vi.advanceTimersByTimeAsync(750);
        expect(mocks.success).toHaveBeenCalledExactlyOnceWith('Order filled: Buy 2 BTC @ $100');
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
        expect(arePerpsNotificationsActive(user)).toBe(false);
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
