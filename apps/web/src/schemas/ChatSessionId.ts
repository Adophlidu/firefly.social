import { z } from 'zod/v3';

// Opaque eve session token; the charset keeps it a single path segment when interpolated upstream.
export const ChatSessionId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
