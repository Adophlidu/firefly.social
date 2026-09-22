import type { ReactNode } from 'react';

import { AsideSlot } from '#/components/AsideSlot.js';

// The right aside. `(override)` holds the routes with an aside of their own;
// page.tsx (home), [...rest] (everything else) and default.tsx render nothing
// so the persistent default content in AsideSlot shows instead.
export default function Layout({ children }: { children: ReactNode }) {
    return <AsideSlot>{children}</AsideSlot>;
}
