import type { SourceInURL } from '@dimensiondev/enums';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { z } from 'zod/v3';

import { narrowToSocialSourceInURL } from '#/helpers/narrowToSocialSource.js';
import { resolveSource } from '#/helpers/resolveSource.js';

export const SourceSchema = z
    .string()
    .optional()
    .transform((v) => {
        if (!v) return;

        try {
            return resolveSource(v as SourceInURL);
        } catch {
            return;
        }
    });

export const SocialSourceSchema = z
    .string()
    .optional()
    .transform((v) => {
        if (!v) return;

        try {
            const sourceInURL = narrowToSocialSourceInURL(v as SourceInURL);
            return resolveSocialSource(sourceInURL);
        } catch {
            return;
        }
    });
