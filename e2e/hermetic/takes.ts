import { createHash } from 'node:crypto';

import { type Locator, type Page } from '@playwright/test';

import { expect, test } from './fixtures';
import {
    ALLOW_NO_SERVER_MOCK_ENV,
    ALLOW_TAKES_DISABLED_ENV,
    PROBE_ENV,
    type ServerProbe,
    serverMockProblem,
    takesProblem,
} from './serverProbe';

/**
 * Shared pieces of the FW-8380 Takes specs: the server precondition, the LTP-1 digest, the New Take
 * composer and a publish interceptor that records what a Take would publish without publishing it.
 */

function serverProbe(): ServerProbe {
    const raw = process.env[PROBE_ENV];
    if (!raw) {
        throw new Error(
            `${PROBE_ENV} is not set: run the hermetic specs with --config=playwright.hermetic.config.ts, ` +
                'whose global setup probes the server.',
        );
    }
    return JSON.parse(raw) as ServerProbe;
}

function gate(problem: string | null, allowEnv: string) {
    if (!problem) return;
    // Global setup already failed the run unless the opt-out is set; this covers runs that bypass it.
    if (!process.env[allowEnv]) throw new Error(problem);
    test.skip(true, problem);
}

/** `test.beforeEach(requireTakes)`: skips (with the opt-out) or fails when the server has Takes off. */
export function requireTakes() {
    gate(takesProblem(serverProbe()), ALLOW_TAKES_DISABLED_ENV);
}

/** `test.beforeEach(requireServerMock)` for specs of pages that load their data on the server. */
export function requireServerMock() {
    gate(serverMockProblem(serverProbe()), ALLOW_NO_SERVER_MOCK_ENV);
}

const BASE32 = 'abcdefghijklmnopqrstuvwxyz234567';

/** LTP-1 digest, recomputed independently of the app: SHA-256(`ltp1:<kind>:<id>`), 20 bytes, base32. */
export function ltp1Digest(kind: 'asset' | 'entity' | 'trade' | 'transaction', id: string) {
    const bytes = createHash('sha256').update(`ltp1:${kind}:${id}`).digest().subarray(0, 20);
    let bits = 0;
    let value = 0;
    let output = '';
    for (const byte of bytes) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    return output;
}

/**
 * Opens the composer from `opener`, checks it is the New Take composer (title, reply setting, and no
 * channel chip: a Take never publishes into a club) and returns the dialog, still open.
 */
export async function openNewTakeComposer(page: Page, opener: Locator) {
    await opener.click();
    // The headlessui dialog root has no box of its own; its title is what is visible.
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('New Take', { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(dialog.getByText('Everyone can reply', { exact: true })).toBeVisible();
    await expect(dialog.getByText('#Home', { exact: true })).toHaveCount(0);
    return dialog;
}

export async function closeComposer(page: Page, dialog: Locator) {
    await page.keyboard.press('Escape');
    await expect(dialog.getByText('New Take', { exact: true })).toBeHidden();
}

/** The Lens metadata a publish would upload: `lens.tags` and the `ltp1.context` envelope. */
export interface PublishedMetadata {
    tags: string[];
    attributes: Array<{ key: string; value: string }>;
    content?: string;
}

export interface PublishLog {
    /** Metadata bodies sent to Lens storage (the upload is answered with an error). */
    uploads: PublishedMetadata[];
    /** Lens GraphQL mutations sent (each answered with an error). */
    lensMutations: string[];
    /** Non-GET Firefly API calls (each answered with a 404). */
    fireflyWrites: string[];
}

const LENS_ACCOUNT = `0x${'e3'.repeat(20)}`;
const LENS_NAMESPACE = '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615';

function fakeJwt(sub: string) {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub, act: { sub }, iat: now, exp: now + 7 * 86400 })}.sig`;
}

/**
 * Lets the seeded session compose a Take through a (fake) Firefly Lens account, and stops every
 * write at the network layer: Lens storage uploads, Lens mutations and Firefly non-GET calls are
 * recorded and answered with an error, so nothing is ever published.
 *
 * Playwright tries the most recently added route first, so call it after the spec's catch-all
 * 404 stubs and before its specific stubs: those still answer their (POST) reads, everything else
 * reaches this. A Lens request the spec does not answer must `route.fallback()` to it; it answers
 * any non-mutation with a 404, so nothing reaches the real Lens API.
 */
export async function interceptPublish(page: Page): Promise<PublishLog> {
    const log: PublishLog = { uploads: [], lensMutations: [], fireflyWrites: [] };
    await page.route(/^https:\/\/api(-dev)?\.firefly\.land\//, (route) => {
        const request = route.request();
        if (request.url().includes('/v2/lens_account/account')) {
            const token = fakeJwt(LENS_ACCOUNT);
            return route.fulfill({
                json: {
                    code: 200,
                    data: [
                        {
                            status: 'success',
                            lens_account: LENS_ACCOUNT,
                            lens_access_token: token,
                            lens_id_token: token,
                            lens_refresh_token: token,
                            lens_name: 'hermetic',
                        },
                    ],
                },
            });
        }
        if (request.method() !== 'GET') {
            log.fireflyWrites.push(`${request.method()} ${new URL(request.url()).pathname}`);
            return route.fulfill({ status: 404, json: { code: 404, error: ['hermetic: write blocked'] } });
        }
        return route.fallback();
    });
    await page.route('https://api.lens.xyz/**', (route) => {
        const body = route.request().postData() ?? '';
        // The composer loads the publishing account before it uploads anything.
        if (body.includes('"operationName":"FireflyLensAccount"') && body.includes(LENS_ACCOUNT)) {
            return route.fulfill({
                json: {
                    data: {
                        account: {
                            address: LENS_ACCOUNT,
                            owner: LENS_ACCOUNT,
                            username: { localName: 'hermetic', namespace: LENS_NAMESPACE, value: 'lens/hermetic' },
                            metadata: { name: 'Hermetic', bio: null, picture: null, attributes: [] },
                            operations: null,
                            hasSubscribed: false,
                        },
                    },
                },
            });
        }
        if (/"query"\s*:\s*"\s*mutation/.test(body)) {
            log.lensMutations.push(body);
            return route.fulfill({ json: { errors: [{ message: 'hermetic: mutation blocked' }] } });
        }
        return route.fulfill({ status: 404, json: { errors: [{ message: 'not stubbed in the hermetic suite' }] } });
    });
    await page.route(/grove\.storage/, (route) => {
        const body = route.request().postData();
        if (body) {
            const metadata = JSON.parse(body) as { lens?: PublishedMetadata };
            if (metadata.lens) log.uploads.push(metadata.lens);
        }
        return route.fulfill({ status: 500, json: { error: 'hermetic: upload blocked' } });
    });
    return log;
}

/** Types into the open composer, presses Send and waits for the (blocked) metadata upload. */
export async function publishTake(dialog: Locator, log: PublishLog, text = 'Hermetic Take, never published.') {
    await dialog.locator('[contenteditable="true"]').first().click();
    await dialog.page().keyboard.type(text);
    await dialog.getByRole('button', { name: 'Send post', exact: true }).click();
    await expect.poll(() => log.uploads.length, { message: 'no Lens metadata upload', timeout: 60_000 }).toBe(1);
    const [metadata] = log.uploads;
    return metadata;
}

/** The single `ltp1.context` envelope of a published Take. */
export function readContext(metadata: PublishedMetadata) {
    const attributes = metadata.attributes.filter((attribute) => attribute.key === 'ltp1.context');
    expect(attributes, 'one ltp1.context attribute').toHaveLength(1);
    return JSON.parse(attributes[0].value) as {
        version: string;
        contexts: Array<{ type?: string; id?: string; data?: Record<string, unknown> }>;
    };
}
