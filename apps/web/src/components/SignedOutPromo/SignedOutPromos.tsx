'use client';

import { memo } from 'react';

import { SignedOutSignupBanner } from '#/components/SignedOutPromo/SignedOutSignupBanner.js';
import { usePathname } from '#/esm/navigation.js';
import { resolveSignedOutPromo } from '#/helpers/resolveSignedOutPromo.js';

/**
 * The signed-out banner of the content column, picked per route by
 * `resolveSignedOutPromo`. Leads the column on purpose: the banner dock sticks from here to its bottom.
 */
export const SignedOutPromos = memo(function SignedOutPromos() {
    const pathname = usePathname();
    const promo = resolveSignedOutPromo(pathname);
    if (!promo) return null;

    const source = promo.page === 'profile' || promo.page === 'post' ? pathname.split('/')[2] : undefined;

    return promo.banner ? (
        <SignedOutSignupBanner key={promo.key} promoKey={promo.key} page={promo.page} source={source} />
    ) : null;
});
