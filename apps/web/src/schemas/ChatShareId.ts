import { z } from 'zod/v3';

// eve share link id (22-char base64url today); the charset keeps it a single path segment upstream.
export const ChatShareId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
