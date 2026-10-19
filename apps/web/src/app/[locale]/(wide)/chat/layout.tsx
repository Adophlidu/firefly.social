import type { ReactNode } from 'react';

import { ChatAccessGate } from '#/components/ChatAccessGate.js';

export default function Layout({ children }: { children: ReactNode }) {
    return <ChatAccessGate>{children}</ChatAccessGate>;
}
