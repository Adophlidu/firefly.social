#!/usr/bin/env node
// Feed performance measurements for apps/web (#12309). Prints one JSON object per run.
// Usage: pnpm perf:measure [--base http://localhost:3000] [--scenario all|scroll|cycles|idle|video|prefetch]
//                          [--cycles 6] [--screens 15] [--headed]
// See e2e/perf/README.md for what each number means and how to compare runs.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from '@playwright/test';

const SCENARIOS = ['scroll', 'cycles', 'idle', 'video', 'prefetch'];
const CYCLE_ROUTES = [
    '/posts',
    '/trades',
    '/predictions',
    '/explore/prediction/trending',
    '/perpetuals/BTC',
    '/events',
];
const VIDEO_URL = /\.m3u8|\.ts(\?|$)|\.m4s|\.mp4/i;

const { values: args } = parseArgs({
    options: {
        base: { type: 'string', default: process.env.FF_PERF_BASE_URL ?? 'http://localhost:3000' },
        scenario: { type: 'string', default: 'all' },
        cycles: { type: 'string', default: '6' },
        screens: { type: 'string', default: '15' },
        headed: { type: 'boolean', default: false },
    },
});

const base = args.base.replace(/\/$/, '');
const scenarios = args.scenario === 'all' ? SCENARIOS : args.scenario.split(',');
for (const name of scenarios) {
    if (!SCENARIOS.includes(name)) throw new Error(`Unknown scenario "${name}". Use one of: ${SCENARIOS.join(', ')}`);
}

/** Test deployments gate every page behind FIREFLY_DEV_KEY; read it from the env or apps/web/.env.local. */
function readDevKey() {
    if (process.env.FIREFLY_DEV_KEY) return process.env.FIREFLY_DEV_KEY;
    const envFile = resolve(dirname(fileURLToPath(import.meta.url)), '../../apps/web/.env.local');
    try {
        const match = readFileSync(envFile, 'utf8').match(/^FIREFLY_DEV_KEY=["']?([^"'\n]*)/m);
        return match?.[1] ?? '';
    } catch {
        return '';
    }
}

async function launch() {
    // Prefer the system Chrome; fall back to Playwright's Chromium (`npx playwright install chromium`).
    try {
        return await chromium.launch({ headless: !args.headed, channel: 'chrome' });
    } catch {
        return chromium.launch({ headless: !args.headed });
    }
}

const browser = await launch();
const devKey = readDevKey();

async function openPage({ trackRaf = false } = {}) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    if (devKey) await context.addCookies([{ name: 'firefly_dev_key', value: devKey, url: base }]);
    if (trackRaf) {
        await context.addInitScript(() => {
            window.__ffRaf = 0;
            const raf = window.requestAnimationFrame.bind(window);
            window.requestAnimationFrame = (callback) => {
                window.__ffRaf++;
                return raf(callback);
            };
        });
    }
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    return { context, page, cdp };
}

async function goto(page, path, settleMs = 15_000) {
    const response = await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    if (response?.status() === 401) throw new Error('Got the dev-key gate page: set FIREFLY_DEV_KEY.');
    await page.waitForTimeout(settleMs);
}

async function metrics(cdp, { gc = true } = {}) {
    if (gc) {
        for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
    }
    const { metrics: list } = await cdp.send('Performance.getMetrics');
    const m = Object.fromEntries(list.map((entry) => [entry.name, entry.value]));
    return {
        listeners: m.JSEventListeners,
        nodes: m.Nodes,
        heapMB: Number((m.JSHeapUsedSize / 1048576).toFixed(1)),
        recalcStyle: m.RecalcStyleCount,
    };
}

async function scroll(page, screens, stepMs = 700) {
    for (let i = 0; i < screens; i++) {
        await page.mouse.wheel(0, 900);
        await page.waitForTimeout(stepMs);
    }
}

/** Least-squares slope per step. */
function slope(values) {
    const n = values.length;
    if (n < 2) return 0;
    const meanX = (n - 1) / 2;
    const meanY = values.reduce((sum, v) => sum + v, 0) / n;
    let num = 0;
    let den = 0;
    values.forEach((v, x) => {
        num += (x - meanX) * (v - meanY);
        den += (x - meanX) ** 2;
    });
    return Number((num / den).toFixed(1));
}

const measurements = {
    /** Listener/DOM/heap growth from scrolling the home feed. */
    async scroll() {
        const { context, page, cdp } = await openPage();
        await goto(page, '/posts');
        const before = await metrics(cdp);
        await scroll(page, Number(args.screens));
        await page.waitForTimeout(2000);
        const after = await metrics(cdp);
        await context.close();
        return { screens: Number(args.screens), before, after };
    },

    /** Per-cycle retained growth over client-side route cycles (same document throughout). */
    async cycles() {
        const { context, page, cdp } = await openPage();
        await goto(page, '/posts');
        const origin = await page.evaluate(() => performance.timeOrigin);
        const samples = [await metrics(cdp)];
        for (let cycle = 0; cycle < Number(args.cycles); cycle++) {
            for (const route of [...CYCLE_ROUTES.slice(1), '/posts']) {
                await page.evaluate((path) => window.next.router.push(path), route);
                await page.waitForTimeout(route === '/posts' ? 3000 : 4000);
                if (route === '/posts') await scroll(page, 5, 500);
            }
            samples.push(await metrics(cdp));
        }
        const sameDocument = (await page.evaluate(() => performance.timeOrigin)) === origin;
        await context.close();
        return {
            cycles: Number(args.cycles),
            routes: CYCLE_ROUTES,
            sameDocument,
            samples,
            slopePerCycle: {
                listeners: slope(samples.map((s) => s.listeners)),
                nodes: slope(samples.map((s) => s.nodes)),
                heapMB: slope(samples.map((s) => s.heapMB)),
            },
        };
    },

    /** Main-thread churn while nothing happens: rAF callbacks and style recalcs per second. */
    async idle() {
        const result = {};
        for (const path of ['/posts', '/predictions']) {
            const { context, page, cdp } = await openPage({ trackRaf: true });
            await goto(page, path, 20_000);
            const rafBefore = await page.evaluate(() => window.__ffRaf);
            const before = await metrics(cdp, { gc: false });
            await page.waitForTimeout(10_000);
            const rafAfter = await page.evaluate(() => window.__ffRaf);
            const after = await metrics(cdp, { gc: false });
            result[path] = {
                rafPerSec: (rafAfter - rafBefore) / 10,
                recalcStylePerSec: (after.recalcStyle - before.recalcStyle) / 10,
            };
            await context.close();
        }
        return result;
    },

    /** HLS/video bytes while scrolling the home feed, then while sitting still. */
    async video() {
        const { context, page, cdp } = await openPage();
        await cdp.send('Network.enable');
        const phases = {
            load: { requests: 0, bytes: 0 },
            scroll: { requests: 0, bytes: 0 },
            idle: { requests: 0, bytes: 0 },
        };
        const ids = new Map();
        let phase = 'load';
        cdp.on('Network.requestWillBeSent', (event) => {
            if (!VIDEO_URL.test(event.request.url)) return;
            ids.set(event.requestId, phase);
            phases[phase].requests++;
        });
        cdp.on('Network.loadingFinished', (event) => {
            const owner = ids.get(event.requestId);
            if (owner) phases[owner].bytes += event.encodedDataLength;
        });
        await goto(page, '/posts', 30_000);
        phase = 'scroll';
        const seen = new Set();
        for (let i = 0; i < 30; i++) {
            await scroll(page, 1, 800);
            const sources = await page.evaluate(() =>
                [...document.querySelectorAll('video')].map((v) => v.poster || v.currentSrc || v.src),
            );
            sources.forEach((src) => seen.add(src));
        }
        await page.waitForTimeout(3000);
        phase = 'idle';
        await page.waitForTimeout(30_000);
        await context.close();
        const mb = (bytes) => Number((bytes / 1048576).toFixed(2));
        return {
            videosSeen: seen.size,
            load30s: { requests: phases.load.requests, MB: mb(phases.load.bytes) },
            scroll30Screens: { requests: phases.scroll.requests, MB: mb(phases.scroll.bytes) },
            idle30s: { requests: phases.idle.requests, MB: mb(phases.idle.bytes) },
        };
    },

    /** RSC prefetches fired while scrolling each feed. Only meaningful against `next start`. */
    async prefetch() {
        const result = {};
        for (const path of ['/posts', '/trades', '/predictions']) {
            const { context, page } = await openPage();
            const routes = {};
            let total = 0;
            let counting = false;
            page.on('request', (request) => {
                if (!counting) return;
                const url = new URL(request.url());
                if (!url.searchParams.has('_rsc')) return;
                total++;
                const key = url.pathname
                    .replace(/0x[0-9a-fA-F]{6,}/g, ':addr')
                    .split('/')
                    .slice(0, 3)
                    .join('/');
                routes[key] = (routes[key] ?? 0) + 1;
            });
            await goto(page, path, 20_000);
            counting = true;
            await scroll(page, 40, 1000);
            counting = false;
            result[path] = {
                rscRequests: total,
                topRoutes: Object.entries(routes)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5),
            };
            await context.close();
        }
        return result;
    },
};

const output = { base, at: new Date().toISOString(), results: {} };
try {
    for (const name of scenarios) {
        process.stderr.write(`[perf] ${name}…\n`);
        output.results[name] = await measurements[name]();
    }
} finally {
    await browser.close();
}
console.log(JSON.stringify(output, null, 2));
