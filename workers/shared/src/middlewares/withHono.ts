import type { Context, TypedResponse } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { JSONParsed } from 'hono/utils/types';

export async function withHono<T>(
    c: Context,
    fn: () => Promise<T>,
): Promise<Response & TypedResponse<JSONParsed<{ success: true; data: Awaited<T> }>, ContentfulStatusCode, 'json'>> {
    const data = await fn();
    return c.json({ success: true as const, data });
}
