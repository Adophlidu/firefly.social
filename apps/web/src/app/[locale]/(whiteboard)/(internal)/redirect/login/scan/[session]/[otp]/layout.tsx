import type { ReactNode } from 'react';

// The shared application providers read pathname while the scan credentials
// are unresolved. Keep the blocking boundary on this dynamic callback only.
export const instant = false;

export default function Layout({ children }: { children: ReactNode }) {
    return children;
}
