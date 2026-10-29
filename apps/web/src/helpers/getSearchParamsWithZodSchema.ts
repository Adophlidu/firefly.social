import type { NextRequest } from 'next/server.js';
import type { ZodObject, ZodRawShape } from 'zod/v3';

export function getSearchParamsWithZodSchema<T extends ZodRawShape>(request: NextRequest, schema: ZodObject<T>) {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    return schema.parse(searchParams);
}
