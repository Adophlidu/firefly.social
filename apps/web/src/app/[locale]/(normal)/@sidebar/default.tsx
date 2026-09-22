// Unreachable safety net: page.tsx covers the home route and [...rest] every
// other URL, so the slot never goes unmatched. Kept so a future slot page
// with a narrower match still has a fallback.
export default function Default() {
    return null;
}
