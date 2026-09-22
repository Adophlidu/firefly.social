// Soft navigation keeps a parallel slot's previous page when the new URL has
// no match in the slot, so this catch-all (with page.tsx for the home route)
// makes every route without an override resolve to an empty page and the
// default aside in the slot layout takes over. It never reads its params and
// stays prerenderable.
export default function Page() {
    return null;
}
