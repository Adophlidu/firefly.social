import { isHttpUrl } from '@dimensiondev/iframe-bridge';

/**
 * Images `COMPOSE` may fetch. http(s) covers remote images; base64 data URLs cover
 * the wallet share PNG (`FileReader.readAsDataURL` of an image/png blob). Other
 * schemes (`javascript:`, `file:`, `data:text/html`) are refused.
 */
const COMPOSE_DATA_IMAGE_URL = /^data:image\/(?:png|jpe?g|gif|webp);base64,/i;

export function isComposeImageUrl(url: unknown): url is string {
    return typeof url === 'string' && (isHttpUrl(url) || COMPOSE_DATA_IMAGE_URL.test(url));
}
