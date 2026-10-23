// Children-slot fallback for the (normal) layout. Strict route matching
// (Next 16.4) attaches the @sidebar catch-all to every /[locale] route, which
// pulls this level's children slot into the completeness check for those
// routes; without a default here they are all pruned as unrenderable. Never
// rendered for real URLs: every (normal) page has a matching page.tsx.
export default function Default() {
    return null;
}
