import { notFound } from '#/esm/navigation/server.js';

// Without this, /:locale/event has no matching leaf under this route group and
// falls through to the [locale] dynamic segment, which treats "event" as a
// locale value and renders the home page instead of a 404.
export default function Page() {
    notFound();
}
