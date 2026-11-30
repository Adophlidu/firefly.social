import type { Context, TypedResponse } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { JSONParsed } from 'hono/utils/types';

type WithHonoBody<T> = { success: true; data: Awaited<T> };

export async function withHono<T>(
    c: Context,
    fn: () => Promise<T>,
): Promise<Response & TypedResponse<JSONParsed<WithHonoBody<T>>, ContentfulStatusCode, 'json'>> {
    const data = await fn();
    return c.json<WithHonoBody<T>>({ success: true, data });
}
