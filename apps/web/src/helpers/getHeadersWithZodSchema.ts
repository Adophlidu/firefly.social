import type { NextRequest } from 'next/server.js';
import type { ZodObject, ZodRawShape } from 'zod/v3';

export function getHeadersWithZodSchema<T extends ZodRawShape>(request: NextRequest, schema: ZodObject<T>) {
    const headers = Object.fromEntries(request.headers.entries());
    return schema.parse(headers);
}
