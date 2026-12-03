// Opt this parallel `[id]` page out of instant-navigation validation alongside the main
// `polymarket/event/[id]/page.tsx`; otherwise Next.js still validates the combined
// `[id]` boundary in ShellStatic mode and flags the main page's uncached fetch.
export const instant = false;

// The sidebar renders in the parent `polymarket/event/layout.tsx` so switching `[id]`
// does not remount it. Keep this page so `@sidebar/(override)` matches `/polymarket/event/[id]`.
export default function PolymarketEventSidebarPage() {
    return null;
}
