import { createErrorResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { InlineErrorV2 } from 'twitter-api-v2';

export function createTwitterErrorResponseJSON(errors: InlineErrorV2[] | undefined) {
    if (Array.isArray(errors)) {
        const forbiddenError = errors.find(({ title }) => title === 'Forbidden');
        if (forbiddenError) return createErrorResponseJson(forbiddenError.detail, { status: 403 });
        const notFoundError = errors.find(({ title }) => title === 'Not Found Error');
        if (notFoundError) {
            return createErrorResponseJson(`${notFoundError.title}: ${notFoundError.detail}`, { status: 404 });
        }
        return createErrorResponseJson(errors.map(({ title, detail }) => `${title}: ${detail}`).join('\n'), {
            status: 504,
        });
    }
    return createErrorResponseJson('Unknown error.', { status: 500 });
}
