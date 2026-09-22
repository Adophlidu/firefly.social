// The home route uses the default aside rendered by the slot layout. Every
// other route without an override goes through [...rest]; an optional
// catch-all cannot cover both because it would have the same specificity as
// the home page.
export default function Page() {
    return null;
}
