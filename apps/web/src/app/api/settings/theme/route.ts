import { SiteCookies } from '@dimensiondev/enums';
import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { normalizeRootClass } from '@dimensiondev/utils/resolveIsDarkMode';
import { type NextRequest, NextResponse } from 'next/server.js';
import { z } from 'zod/v3';

import { getSearchParamsWithZodSchema } from '#/helpers/getSearchParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';

type RootClass = NonNullable<ReturnType<typeof normalizeRootClass>>;

// Kept in lockstep with normalizeRootClass() in packages/utils; the value ends up in
// Set-Cookie, so only these two literals may pass.
const ROOT_CLASSES = ['dark', 'light'] as const satisfies readonly RootClass[];

const ROOT_CLASS_COOKIE_MAX_AGE = 10 * 365 * 24 * 60 * 60; // 10 years

const SearchParamsSchema = z.object({
    root_class: z.enum(ROOT_CLASSES),
});

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const { root_class: rootClass } = getSearchParamsWithZodSchema(request, SearchParamsSchema);

    const json = createSuccessResponseJson(null);
    const response = new NextResponse(json.body, json);
    // Read client-side by useCookie(), so not HttpOnly.
    response.cookies.set(SiteCookies.FireflyRootClass, rootClass, {
        path: '/',
        maxAge: ROOT_CLASS_COOKIE_MAX_AGE,
        sameSite: 'lax',
        secure: true,
    });

    return response;
});
