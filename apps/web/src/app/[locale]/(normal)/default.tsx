import { notFound } from 'next/navigation.js';

// Children-slot fallback for the (normal) layout. Strict route matching
// (Next 16.4) attaches the @sidebar catch-all to every /[locale] route, so the
// children slot needs a default to pass the completeness check. Every real
// (normal) URL has a page.tsx; reaching this default means the URL matched only
// the sidebar catch-all, i.e. no page exists, so render the 404.
export default function Default() {
    notFound();
}
