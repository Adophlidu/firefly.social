/* eslint-disable @next/next/no-img-element */
import type { HTMLProps } from 'react';

import { getPublicUrl } from '#/helpers/getPublicUrl.js';

export const OG_FALLBACK_AVATAR = getPublicUrl('/image/firefly-light-avatar.svg');
export const OG_FALLBACK_IMAGE = getPublicUrl('/image/fallback-square-light.svg');

export function OgImage({ src, ...props }: Pick<HTMLProps<'img'>, 'src' | 'alt' | 'width' | 'height' | 'style'>) {
    return <img alt="img" {...props} src={src} />;
}
