import { FireflyApiError } from '@dimensiondev/utils/error';
import { parseJson } from '@dimensiondev/utils/parseJson';

import { FetchError } from '#/constants/error.js';

/**
 * The Firefly API error code behind a failed request: from the response envelope, or from the
 * body of an HTTP error (the API answers most refusals with a 400 whose body carries the code).
 */
export function getFireflyErrorCode(error: unknown): number | undefined {
    if (error instanceof FireflyApiError) return error.code;
    if (error instanceof FetchError) return parseJson<{ code?: number }>(error.text)?.code;
    return undefined;
}
