import type { NextRequest } from 'next/server.js';
import type { ZodObject, ZodRawShape } from 'zod/v3';

export async function getJsonBodyWithZodSchema<T extends ZodRawShape>(request: NextRequest, schema: ZodObject<T>) {
    const body = await request.json();
    return schema.parse(body);
}
