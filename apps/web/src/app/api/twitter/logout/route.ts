import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';

import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';

export const runtime = 'edge';

export const POST = compose(withTwitterRequestErrorHandler, withRequestErrorHandler({ throwError: true }), async () => {
    return createSuccessResponseJson(null, {
        headers: {
            'Set-Cookie': `twitterToken=; path=/; Max-Age=-1; SameSite=Lax; Secure; HttpOnly;`,
        },
    });
});
