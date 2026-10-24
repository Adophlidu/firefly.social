/**
 * Minimal Polymarket CLOB market-channel client for live moneyline prices.
 *
 * Mirrors the protocol of the web app's MarketsWebSocketProvider (which lives
 * in the mask.social workspace and isn't importable here):
 *   - wss://ws-subscriptions-clob.polymarket.com/ws/market
 *   - subscribe: { type: "markets", assets_ids: [...] }
 *   - keep-alive: literal "PING" text every 10 s
 *   - updates: { event_type: "price_change", price_changes: [...] } with
 *     price_changes[].asset_id / price
 */
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';

const CLOB_WS_URL = 'wss://ws-subscriptions-clob.polymarket.com/ws/market';
const PING_INTERVAL_MS = 10_000;
const MAX_RETRY_ATTEMPTS = 5;

export interface MarketPriceChange {
    asset_id: string;
    best_ask?: string;
    best_bid?: string;
    price?: string;
}

interface PriceChangeMessage {
    event_type?: string;
    price_changes?: MarketPriceChange[];
}

export type PriceListener = (changes: MarketPriceChange[]) => void;

export class ClobMarketSocket {
    private ws: WebSocket | null = null;
    private assetsIds: string[] = [];
    private listeners = new Set<PriceListener>();
    private pingTimer: number | null = null;
    private reconnectAttempts = 0;
    private reconnectTimer: number | null = null;
    private closedByUser = false;

    subscribe(assetsIds: string[], listener: PriceListener): () => void {
        this.assetsIds = assetsIds;
        this.listeners.add(listener);
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.sendSubscription();
        } else if (this.isIdle()) {
            // No socket yet, or the last one gave up after MAX_RETRY_ATTEMPTS.
            this.reconnectAttempts = 0;
            this.connect();
        }
        return () => {
            this.listeners.delete(listener);
        };
    }

    /** Swaps the subscribed asset set (resubscribes when the socket is open). */
    updateAssets(assetsIds: string[]): void {
        if (assetsIds.join(',') === this.assetsIds.join(',')) return;
        this.assetsIds = assetsIds;
        if (this.ws?.readyState === WebSocket.OPEN) this.sendSubscription();
    }

    close(): void {
        this.closedByUser = true;
        if (this.reconnectTimer !== null) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.stopPing();
        if (this.ws) {
            this.ws.onopen = null;
            this.ws.onmessage = null;
            this.ws.onerror = null;
            this.ws.onclose = null;
            if (this.ws.readyState === WebSocket.OPEN) this.ws.close(1000, 'Normal closure');
            this.ws = null;
        }
        this.listeners.clear();
    }

    private connect(): void {
        this.closedByUser = false;

        try {
            this.ws = new WebSocket(CLOB_WS_URL);
            this.ws.onopen = this.handleOpen.bind(this);
            this.ws.onmessage = this.handleMessage.bind(this);
            // No onerror retry: an error is always followed by this close event.
            this.ws.onclose = (event) => {
                this.stopPing();
                if (!event.wasClean && event.code !== 1000) this.scheduleReconnect();
            };
        } catch {
            this.scheduleReconnect();
        }
    }

    private isIdle(): boolean {
        return this.reconnectTimer === null && (!this.ws || this.ws.readyState === WebSocket.CLOSED);
    }

    private handleOpen(): void {
        this.reconnectAttempts = 0;
        this.sendSubscription();
        this.startPing();
    }

    private handleMessage(event: MessageEvent): void {
        const raw = event.data;
        if (typeof raw !== 'string' || raw === 'PONG' || raw === 'pong') return;

        try {
            const message = JSON.parse(raw) as PriceChangeMessage;
            if (message.event_type === 'price_change' && message.price_changes?.length) {
                this.listeners.forEach((listener) => listener(message.price_changes!));
            }
        } catch {
            // Non-JSON frames (book snapshots arrive as arrays) — ignore.
        }
    }

    private sendSubscription(): void {
        if (this.ws?.readyState !== WebSocket.OPEN || !this.assetsIds.length) return;
        this.ws.send(JSON.stringify({ type: 'markets', assets_ids: this.assetsIds }));
    }

    private startPing(): void {
        this.stopPing();
        this.pingTimer = window.setInterval(() => {
            if (this.ws?.readyState === WebSocket.OPEN) this.ws.send('PING');
        }, PING_INTERVAL_MS);
    }

    private stopPing(): void {
        if (this.pingTimer !== null) {
            clearInterval(this.pingTimer);
            this.pingTimer = null;
        }
    }

    private scheduleReconnect(): void {
        if (this.closedByUser) return;
        if (this.reconnectAttempts >= MAX_RETRY_ATTEMPTS) {
            // Live prices silently freeze from here — this report is the only signal.
            // Fires once: nothing reconnects again until a new subscribe resets the counter.
            console.warn('[clobSocket]', `gave up reconnecting after ${this.reconnectAttempts} attempts`);
            captureException(ExceptionId.NETWORK_ERROR, new Error('ClobMarketSocket gave up reconnecting'), {
                handler: 'ClobMarketSocket.scheduleReconnect',
                attempts: this.reconnectAttempts,
            });
            return;
        }
        this.reconnectAttempts += 1;
        const delay = 3000 * this.reconnectAttempts;
        if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
        }, delay);
    }
}
