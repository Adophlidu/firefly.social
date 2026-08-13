import { describe, expect, it } from 'vitest';

import { createErrorResponseJson, createResponseJson, createSuccessResponseJson } from '../createResponseJson';

describe('createResponseJson', () => {
    it('defaults to a 200 status', async () => {
        const response = createResponseJson({ a: 1 });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ a: 1 });
    });

    it('honors an explicit status from init', () => {
        const response = createResponseJson({ a: 1 }, { status: 418 });
        expect(response.status).toBe(418);
    });
});

describe('createErrorResponseJson', () => {
    it('wraps the message in a 500 success:false envelope', async () => {
        const response = createErrorResponseJson('boom');
        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({
            success: false,
            error: { code: expect.any(Number), message: 'boom' },
        });
    });

    it('allows overriding the status', () => {
        const response = createErrorResponseJson('not found', { status: 404 });
        expect(response.status).toBe(404);
    });
});

describe('createSuccessResponseJson', () => {
    it('wraps the data in a 200 success:true envelope', async () => {
        const response = createSuccessResponseJson({ id: 1 });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ success: true, data: { id: 1 } });
    });

    it('allows overriding the status', () => {
        const response = createSuccessResponseJson({ id: 1 }, { status: 201 });
        expect(response.status).toBe(201);
    });
});
