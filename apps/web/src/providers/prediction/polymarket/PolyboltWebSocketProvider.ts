import { parseJson } from '@dimensiondev/utils/parseJson';
import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';

import { fetchJson } from '#/helpers/fetchJson.js';
import { logger } from '#/libs/Logger.js';
import { POLYMARKET_POLYBOLT_WS_URL } from '#/providers/prediction/polymarket/constants.js';
import type { ResponseJson } from '#/types/utility.js';

const MAX_RETRY_ATTEMPTS = 5;
const CREDENTIALS_URL = '/api/polymarket/polybolt-credentials';
const PRICE_CHANNEL = 'price.crypto';

interface PolyboltCredentials {
    apiKey: string;
    secret: string;
    passphrase: string;
}

interface PolyboltPricePoint {
    timestamp: number;
    value: number;
    full_accuracy_value?: string;
}

interface PolyboltPricePayload extends PolyboltPricePoint {
    symbol: string;
    source?: string;
}

/** Acks answer client ops (`authed`, `subscribed`, `error`, `pong`); envelopes carry channel data. */
type PolyboltFrame =
    | { op: string; code?: string; channel?: string }
    | {
          v: number;
          channel: string;
          seq: number;
          ts: number;
          snapshot?: boolean;
          payload: PolyboltPricePayload | { data?: PolyboltPricePoint[] };
      };

function toPrice(point: PolyboltPricePoint) {
    const price = point.full_accuracy_value ? parseFloat(point.full_accuracy_value) : point.value;
    return Number.isFinite(price) && price > 0 ? price : null;
}

/**
 * Live Chainlink reference prices from Polymarket's PolyBolt socket. The price channels require
 * authentication; the socket takes CLOB credentials in an `auth` frame, which this app serves from
 * an API route (see `/api/polymarket/polybolt-credentials`).
 */
export class PolyboltWebSocketProvider {
    private ws: WebSocket | null = null;
    private reconnectAttempts = 0;
    private reconnectDelay = 3000;
    private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    private closed = false;
    private symbol = '';
    private callback: ((price: number, timestamp: number) => void) | null = null;
    private historyCallback: ((points: Array<{ price: number; timestamp: number }>) => void) | null = null;

    private async connect() {
        try {
            const credentials = resolveResponseData(
                await fetchJson<ResponseJson<PolyboltCredentials>>(CREDENTIALS_URL),
            );
            if (this.closed) return;

            this.ws = new WebSocket(POLYMARKET_POLYBOLT_WS_URL);
            this.ws.onopen = () => this.ws?.send(JSON.stringify({ op: 'auth', rid: 'auth', auth: credentials }));
            this.ws.onmessage = this.handleMessage.bind(this);
            this.ws.onerror = (event) => logger.error('PolyboltWebSocketProvider: WebSocket error:', event);
            this.ws.onclose = this.handleClose.bind(this);
        } catch (error) {
            logger.error('PolyboltWebSocketProvider: Failed to connect:', error);
            this.handleReconnect();
        }
    }

    private handleReconnect() {
        if (this.closed || this.reconnectTimer !== null) return;
        if (this.reconnectAttempts >= MAX_RETRY_ATTEMPTS) {
            logger.error('PolyboltWebSocketProvider: Max reconnect attempts reached.');
            return;
        }

        this.reconnectAttempts += 1;
        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            void this.connect();
        }, this.reconnectDelay * this.reconnectAttempts);
    }

    private handleMessage(event: MessageEvent) {
        try {
            const frame = parseJson<PolyboltFrame>(event.data as string);
            if (!frame) return;

            if ('op' in frame) {
                if (frame.op === 'authed') {
                    this.reconnectAttempts = 0;
                    this.sendSubscription();
                } else if (frame.op === 'error') {
                    logger.error('PolyboltWebSocketProvider: Server error:', frame.code);
                    // A revoked or rejected credential: drop the socket and fetch another one.
                    if (frame.code?.startsWith('auth_')) this.ws?.close(4001, frame.code);
                }
                return;
            }

            if (frame.channel !== PRICE_CHANNEL) return;

            if (frame.snapshot) {
                const data = 'data' in frame.payload ? (frame.payload.data ?? []) : [];
                const points = data.flatMap((point) => {
                    const price = toPrice(point);
                    return price === null ? [] : [{ price, timestamp: point.timestamp }];
                });
                this.historyCallback?.(points);
                const last = points.at(-1);
                if (last) this.callback?.(last.price, last.timestamp);
                return;
            }

            if (!('symbol' in frame.payload)) return;
            const price = toPrice(frame.payload);
            if (price !== null) this.callback?.(price, frame.payload.timestamp || frame.ts || Date.now());
        } catch (error) {
            logger.error('PolyboltWebSocketProvider: Error handling message:', error);
        }
    }

    private handleClose(event: CloseEvent) {
        this.ws = null;
        if (event.code !== 1000) this.handleReconnect();
    }

    private sendSubscription() {
        if (this.ws?.readyState !== WebSocket.OPEN || !this.symbol) return;

        this.ws.send(
            JSON.stringify({
                op: 'subscribe',
                rid: 'subscribe',
                subscriptions: [{ channel: PRICE_CHANNEL, filter: { symbol: this.symbol } }],
            }),
        );
    }

    /** `symbol` is a PolyBolt pair such as `btcusd`. */
    public subscribe(
        symbol: string,
        callback: (price: number, timestamp: number) => void,
        historyCallback?: (points: Array<{ price: number; timestamp: number }>) => void,
    ) {
        this.symbol = symbol;
        this.callback = callback;
        this.historyCallback = historyCallback ?? null;
        this.closed = false;

        if (this.ws?.readyState === WebSocket.OPEN) {
            this.sendSubscription();
            return;
        }

        void this.connect();
    }

    public close() {
        this.closed = true;

        if (this.reconnectTimer !== null) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        if (this.ws) {
            this.ws.onopen = null;
            this.ws.onmessage = null;
            this.ws.onerror = null;
            this.ws.onclose = null;

            if (this.ws.readyState === WebSocket.OPEN) {
                this.ws.close(1000, 'Normal closure');
            }

            this.ws = null;
        }

        this.symbol = '';
        this.callback = null;
        this.historyCallback = null;
    }
}
