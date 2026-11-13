import { RelationLoadingFallback } from '#/app/[locale]/(normal)/(detail)/profile/pages/RelationLoadingFallback.js';

// Wraps the [category] segment including its layout, which awaits params before its own Suspense.
export default function Loading() {
    return <RelationLoadingFallback />;
}
