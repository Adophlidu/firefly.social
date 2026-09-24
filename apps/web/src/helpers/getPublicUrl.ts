import { SITE_URL } from '@dimensiondev/envs/web';
import { isServer } from '@tanstack/react-query';
import urlcat from 'urlcat';

// The bypass secret stays in the query string here: these URLs are only ever
// fetched by Satori inside `ImageResponse`, which uses its own fetch and cannot
// carry a header, and they always point at our own SITE_URL.
export function getPublicUrl(pathname: string) {
    return urlcat(
        SITE_URL,
        pathname,
        isServer
            ? {
                  'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
              }
            : {},
    );
}
