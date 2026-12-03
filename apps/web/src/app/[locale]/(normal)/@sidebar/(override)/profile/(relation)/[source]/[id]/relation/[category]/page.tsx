// Opt this parallel `[category]` page out of instant-navigation validation alongside the main
// `relation/[category]/page.tsx`; otherwise Next.js validates the combined `[category]` boundary.
export const instant = false;

// The aside renders in the parent `relation/layout.tsx` so switching relation tabs
// does not remount it. Keep this page so `@sidebar/(override)` matches `/relation/[category]`.
export default function RelationSidebarPage() {
    return null;
}
