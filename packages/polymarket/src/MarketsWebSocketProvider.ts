import { parseJson } from '@dimensiondev/utils/parseJson';

/** The subset of the apps' `Logger` this client writes to. */
export interface MarketsWebSocketLogger {
    info(...args: unknown[]): void;
    warn(...args: unknown[]): void;
    error(...args: unknown[]): void;
}

const POLYMARKET_WS_URL = 'wss://ws-subscriptions-clob.polymarket.com';
const MARKET_CHANNEL = 'market';
const MAX_RETRY_ATTEMPTS = 5;

export interface MarketPriceChangeData {
    asset_id: string;
    best_ask: string;
    best_bid: string;
    hash: string;
    price: string;
    side: 'BUY' | 'SELL';
    size: string;
}

interface MarketPriceChangeMessage {
    event_type: 'price_change' | '';
    market: string;
    timestamp: string;
    price_changes: MarketPriceChangeData[];
}
type MarketOrderBookChangeMessage = Array<{
    event_type: 'book';
    market: string;
    asks: Array<{ price: string; size: string }>;
    bids: Array<{ price: string; size: string }>;
    hash: string;
    last_trade_price: string;
    timestamp: string;
}>;

export type MarketMessage = MarketPriceChangeMessage | MarketOrderBookChangeMessage;

export class MarketsWebSocketProvider {
    private ws: WebSocket | null = null;
    private reconnectAttempts = 0;
    private reconnectDelay = 3000;
    private isConnected = false;
    private pingInterval: number | null = null;
    private assetsIds: string[] = [];
    private onEventCallbacks: Set<(message?: MarketMessage) => void> = new Set();
    private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(private readonly logger: MarketsWebSocketLogger) {}

    private connect() {
        const fullUrl = `${POLYMARKET_WS_URL}/ws/${MARKET_CHANNEL}`;

        try {
            this.ws = new WebSocket(fullUrl);
            this.setupEventHandlers();
        } catch (error) {
            this.logger.error('Failed to create WebSocket:', error);
            this.handleReconnect();
        }
    }

    private handleReconnect() {
        if (this.reconnectAttempts >= MAX_RETRY_ATTEMPTS) {
            this.logger.error('Max reconnect attempts reached. Giving up.');
            return;
        }

        this.reconnectAttempts += 1;
        const delay = this.reconnectDelay * this.reconnectAttempts;

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            if (!this.isConnected) {
                this.logger.info(`Attempting to reconnect... (Attempt ${this.reconnectAttempts})`);
                this.connect();
            }
        }, delay);
    }

    private setupEventHandlers() {
        if (!this.ws) return;

        this.ws.onmessage = this.handleMessage.bind(this);
        this.ws.onerror = this.handleError.bind(this);
        this.ws.onclose = this.handleClose.bind(this);
        this.ws.onopen = this.handleOpen.bind(this);
    }

    private handleMessage(event: MessageEvent) {
        try {
            const message = event.data;
            if (message === 'PONG' || message === 'ping') return;

            const parsedMessage = parseJson<MarketMessage>(message);
            this.onEventCallbacks.forEach((cb) => cb(parsedMessage));
        } catch (error) {
            this.logger.error('Error handling message:', error);
        }
    }

    private handleError(event: Event) {
        this.logger.error('WebSocket error:', event);
        this.handleReconnect();
    }

    private handleClose(event: CloseEvent) {
        this.logger.info('WebSocket closed:', {
            code: event.code,
            reason: event.reason,
            wasClean: event.wasClean,
        });

        this.isConnected = false;
        this.cleanupPingInterval();

        if (!event.wasClean && event.code !== 1000) {
            this.handleReconnect();
        }
    }

    private handleOpen() {
        this.logger.info('WebSocket connection opened');
        this.isConnected = true;
        this.reconnectAttempts = 0;

        this.sendInitialSubscription();
        this.startPing();
    }

    private cleanupPingInterval(): void {
        if (this.pingInterval !== null) {
            clearInterval(this.pingInterval);
            this.pingInterval = null;
        }
    }

    private sendInitialSubscription() {
        if (this.ws?.readyState !== WebSocket.OPEN) {
            this.logger.warn('WebSocket is not open, cannot send initial subscription');
            return;
        }
        if (!this.assetsIds.length) {
            this.logger.warn('No asset IDs to subscribe to');
            return;
        }

        this.ws.send(
            JSON.stringify({
                type: 'markets',
                assets_ids: this.assetsIds,
            }),
        );
    }

    private startPing(): void {
        this.cleanupPingInterval();

        this.pingInterval = window.setInterval(() => {
            if (this.ws?.readyState === WebSocket.OPEN) {
                this.ws.send('PING');
            }
        }, 10000);
    }

    public close(): void {
        this.logger.info('Closing WebSocket connection');

        if (this.reconnectTimer !== null) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        this.cleanupPingInterval();

        if (this.ws) {
            this.ws.onmessage = null;
            this.ws.onerror = null;
            this.ws.onclose = null;
            this.ws.onopen = null;

            if (this.ws.readyState === WebSocket.OPEN) {
                this.ws.close(1000, 'Normal closure');
            }

            this.ws = null;
        }

        this.assetsIds = [];
        this.onEventCallbacks.clear();
        this.isConnected = false;
    }

    public subscribeToMarket(assetsIds: string[], callback: (message?: MarketMessage) => void): () => void {
        this.assetsIds = assetsIds;
        this.onEventCallbacks.add(callback);

        if (this.ws?.readyState === WebSocket.OPEN) {
            this.sendInitialSubscription();
        } else {
            this.connect();
        }

        return () => {
            this.onEventCallbacks.delete(callback);
        };
    }
}
