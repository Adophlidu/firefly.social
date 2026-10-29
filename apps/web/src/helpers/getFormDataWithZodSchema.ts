import type { NextRequest } from 'next/server.js';
import type { ZodObject, ZodRawShape } from 'zod/v3';

export async function getFormDataWithZodSchema<T extends ZodRawShape>(request: NextRequest, schema: ZodObject<T>) {
    const formData = await request.formData();
    return schema.parse(Object.fromEntries(formData.entries()));
}
