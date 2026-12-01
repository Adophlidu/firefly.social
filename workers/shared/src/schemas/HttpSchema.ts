import z from 'zod';

export const HttpUrl = z
    .string()
    .url()
    .regex(/^(https?:\/\/)/);
