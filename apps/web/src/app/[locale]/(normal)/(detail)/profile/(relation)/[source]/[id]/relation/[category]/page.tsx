import { isFollowCategory, REQUIRE_LOGIN_FOLLOWING_CATEGORY } from '@dimensiondev/constants/computed';
import type { FollowCategory, ProfilePageSourceInURL } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { notFound } from 'next/navigation.js';

import { RelationContentList } from '#/app/[locale]/(normal)/(detail)/profile/pages/RelationContentList.js';
import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';

// Intentionally suspend to the parent `relation/layout.tsx` Suspense boundary so switching
// between Followers / Following / Mutuals keeps the header, tabs, and current list visible
// with the top progress bar instead of flashing loading states.
export const instant = false;

interface Props extends LayoutProps<{ id: string; category: string; source: ProfilePageSourceInURL }> {}

export default async function Page(props: Props) {
    const params = await props.params;
    if (!isFollowCategory(params.category)) notFound();
    const category = params.category as FollowCategory;

    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isSocialSource(source) || source === Source.Twitter) notFound();

    return (
        <LoginRequiredGuard source={source} required={REQUIRE_LOGIN_FOLLOWING_CATEGORY.includes(category)}>
            <RelationContentList category={category} />
        </LoginRequiredGuard>
    );
}
