import { describe, expect, test } from 'vitest';

import { generateSHA256JWT } from '../generateSHA256JWT';

describe('generateSHA256JWT', () => {
    test('produces a JWT-shaped string of base64url header, payload, and signature', async () => {
        const jwt = await generateSHA256JWT({ client_from: 'web' }, 'secret');
        const parts = jwt.split('.');

        expect(parts).toHaveLength(3);
        for (const part of parts) {
            expect(part).toMatch(/^[A-Za-z0-9_-]+$/);
        }
    });

    test('signing the same payload and secret twice yields the same signature', async () => {
        const payload = { client_from: 'web' };
        const jwtA = await generateSHA256JWT(payload, 'secret');
        const jwtB = await generateSHA256JWT(payload, 'secret');

        expect(jwtA).toBe(jwtB);
    });

    test('a different secret produces a different signature', async () => {
        const payload = { client_from: 'web' };
        const jwtA = await generateSHA256JWT(payload, 'secret-a');
        const jwtB = await generateSHA256JWT(payload, 'secret-b');

        expect(jwtA).not.toBe(jwtB);
    });
});
