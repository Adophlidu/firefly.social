import type { PerpsL2BookEvent, PerpsL2BookLevel } from '@dimensiondev/perps-core';
import BigNumber from 'bignumber.js';
import { Inflate, strFromU8 } from 'fflate';

const MAX_LEVELS_PER_SIDE = 200;
const MAX_COMPRESSED_BYTES = 256 * 1024;
const MAX_DECOMPRESSED_BYTES = 1024 * 1024;
const DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/;
const BASE64_PATTERN = /^(?:[A-Za-z\d+/]{4})*(?:[A-Za-z\d+/]{2}==|[A-Za-z\d+/]{3}=)?$/;

interface FastL2Level {
    p: string;
    s: string;
}

interface FastL2Update {
    c: string;
    t: number;
    l: [FastL2Level[], FastL2Level[]];
    r: [number[], number[]];
}

export type FastL2Frame = { s: PerpsL2BookEvent } | { u: FastL2Update } | { c: string };

function invalidFastL2(message: string) {
    return new Error(`Fast L2 book: ${message}`);
}

function assertTimestamp(value: unknown): asserts value is number {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
        throw invalidFastL2('invalid timestamp');
    }
}

function assertDecimal(value: unknown, field: string): asserts value is string {
    if (typeof value !== 'string' || value.length === 0 || value.length > 64 || !DECIMAL_PATTERN.test(value)) {
        throw invalidFastL2(`invalid ${field}`);
    }
    const decimal = new BigNumber(value);
    if (!decimal.isFinite() || decimal.lte(0)) throw invalidFastL2(`invalid ${field}`);
}

function comparePrices(left: string, right: string) {
    return new BigNumber(left).comparedTo(right) ?? 0;
}

function decodeBase64(value: string) {
    if (
        value.length === 0 ||
        value.length > Math.ceil((MAX_COMPRESSED_BYTES * 4) / 3) + 4 ||
        !BASE64_PATTERN.test(value)
    ) {
        throw invalidFastL2('invalid compressed payload');
    }

    const binary = globalThis.atob(value);
    if (binary.length > MAX_COMPRESSED_BYTES) throw invalidFastL2('compressed payload exceeds byte limit');
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function decodeCompressedUpdate(payload: string): unknown {
    const chunks: Uint8Array[] = [];
    let outputLength = 0;
    const inflate = new Inflate((chunk) => {
        outputLength += chunk.length;
        if (outputLength > MAX_DECOMPRESSED_BYTES) throw invalidFastL2('decompressed payload exceeds byte limit');
        chunks.push(chunk);
    });
    inflate.push(decodeBase64(payload), true);

    const output = new Uint8Array(outputLength);
    let offset = 0;
    for (const chunk of chunks) {
        output.set(chunk, offset);
        offset += chunk.length;
    }

    try {
        return JSON.parse(strFromU8(output));
    } catch {
        throw invalidFastL2('invalid decompressed payload');
    }
}

function assertBookInvariant(levels: [PerpsL2BookLevel[], PerpsL2BookLevel[]]) {
    for (const [side, sideLevels] of levels.entries()) {
        for (let index = 1; index < sideLevels.length; index += 1) {
            const previous = sideLevels[index - 1];
            const current = sideLevels[index];
            if (!previous || !current) throw invalidFastL2('invalid level');
            const comparison = comparePrices(previous.px, current.px);
            if ((side === 0 && comparison <= 0) || (side === 1 && comparison >= 0)) {
                throw invalidFastL2('invalid price order');
            }
        }
    }

    const bestBid = levels[0][0];
    const bestAsk = levels[1][0];
    if (bestBid && bestAsk && comparePrices(bestBid.px, bestAsk.px) >= 0) {
        throw invalidFastL2('crossed book');
    }
}

function parseSnapshot(snapshot: unknown, expectedCoin: string): PerpsL2BookEvent {
    if (!snapshot || typeof snapshot !== 'object') throw invalidFastL2('invalid snapshot');
    const data = snapshot as Partial<PerpsL2BookEvent>;
    if (data.coin !== expectedCoin || !Array.isArray(data.levels)) {
        throw invalidFastL2('invalid snapshot target or levels');
    }
    assertTimestamp(data.time);

    const [bids, asks] = data.levels;
    if (!Array.isArray(bids) || !Array.isArray(asks)) throw invalidFastL2('invalid snapshot levels');
    if (bids.length > MAX_LEVELS_PER_SIDE || asks.length > MAX_LEVELS_PER_SIDE) {
        throw invalidFastL2('snapshot exceeds level limit');
    }

    const normalize = (levels: PerpsL2BookLevel[]) =>
        levels.map((level) => {
            assertDecimal(level?.px, 'price');
            assertDecimal(level?.sz, 'size');
            if (!Number.isSafeInteger(level?.n) || level.n < 0) throw invalidFastL2('invalid order count');
            return { px: level.px, sz: level.sz, n: level.n };
        });
    const levels: [PerpsL2BookLevel[], PerpsL2BookLevel[]] = [normalize(bids), normalize(asks)];
    assertBookInvariant(levels);
    return { coin: expectedCoin, time: data.time, levels };
}

function parseUpdate(update: unknown, expectedCoin: string): FastL2Update {
    if (!update || typeof update !== 'object') throw invalidFastL2('invalid update');
    const data = update as Partial<FastL2Update>;
    if (data.c !== expectedCoin || !Array.isArray(data.l) || !Array.isArray(data.r)) {
        throw invalidFastL2('invalid update target or levels');
    }
    assertTimestamp(data.t);

    const [bidUpdates, askUpdates] = data.l;
    const [bidRemovals, askRemovals] = data.r;
    if (
        !Array.isArray(bidUpdates) ||
        !Array.isArray(askUpdates) ||
        !Array.isArray(bidRemovals) ||
        !Array.isArray(askRemovals) ||
        [bidUpdates, askUpdates, bidRemovals, askRemovals].some((items) => items.length > MAX_LEVELS_PER_SIDE)
    ) {
        throw invalidFastL2('invalid update bounds');
    }

    const normalizeUpdates = (updates: FastL2Level[]) =>
        updates.map((level) => {
            assertDecimal(level?.p, 'price');
            assertDecimal(level?.s, 'size');
            return { p: level.p, s: level.s };
        });
    const normalizeRemovals = (removals: number[]) =>
        removals.map((index) => {
            if (!Number.isSafeInteger(index) || index < 0) throw invalidFastL2('invalid removal index');
            return index;
        });

    return {
        c: expectedCoin,
        t: data.t,
        l: [normalizeUpdates(bidUpdates), normalizeUpdates(askUpdates)],
        r: [normalizeRemovals(bidRemovals), normalizeRemovals(askRemovals)],
    };
}

function mergeSide(currentLevels: PerpsL2BookLevel[], updates: FastL2Level[], removals: number[], side: 0 | 1) {
    const removedIndexes = new Set<number>();
    for (const index of removals) {
        if (index >= currentLevels.length || removedIndexes.has(index)) throw invalidFastL2('invalid removal index');
        removedIndexes.add(index);
    }

    const levelsByPrice = new Map<string, PerpsL2BookLevel>();
    currentLevels.forEach((level, index) => {
        if (!removedIndexes.has(index)) levelsByPrice.set(level.px, level);
    });
    updates.forEach((level) => levelsByPrice.set(level.p, { px: level.p, sz: level.s, n: 0 }));

    const merged = [...levelsByPrice.values()];
    if (merged.length > MAX_LEVELS_PER_SIDE) throw invalidFastL2('book exceeds level limit');
    merged.sort((left, right) => {
        const comparison = comparePrices(left.px, right.px);
        return side === 0 ? -comparison : comparison;
    });
    return merged;
}

export class FastL2Book {
    private book: PerpsL2BookEvent | null = null;

    constructor(private readonly coin: string) {}

    get hasSnapshot() {
        return this.book !== null;
    }

    apply(frame: FastL2Frame): PerpsL2BookEvent | null {
        if ('s' in frame) {
            this.book = parseSnapshot(frame.s, this.coin);
            return this.book;
        }

        const update = parseUpdate('c' in frame ? decodeCompressedUpdate(frame.c) : frame.u, this.coin);
        if (!this.book) return null;
        if (update.t < this.book.time) throw invalidFastL2('out-of-order update');

        const levels: [PerpsL2BookLevel[], PerpsL2BookLevel[]] = [
            mergeSide(this.book.levels[0], update.l[0], update.r[0], 0),
            mergeSide(this.book.levels[1], update.l[1], update.r[1], 1),
        ];
        assertBookInvariant(levels);
        this.book = { coin: this.coin, time: update.t, levels };
        return this.book;
    }
}
