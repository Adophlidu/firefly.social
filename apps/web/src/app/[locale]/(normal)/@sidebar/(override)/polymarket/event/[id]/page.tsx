// The sidebar renders in the parent `polymarket/event/layout.tsx` so switching `[id]`
// does not remount it. Keep this page so `@sidebar/(override)` matches `/polymarket/event/[id]`.
export default function PolymarketEventSidebarPage() {
    return null;
}
