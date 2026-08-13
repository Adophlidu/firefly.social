import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';

export const runtime = 'edge';

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    return createSuccessResponseJson({ message: 'OK' });
});
