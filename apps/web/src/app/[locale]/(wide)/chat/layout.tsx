import type { ReactNode } from 'react';

import { AmbientBackground } from '#/components/AmbientBackground.js';
import { ChatAccessGate } from '#/components/ChatAccessGate.js';

// This layout persists across `/chat` <-> `/chat/[sessionId]` navigations, so
// the ambient layer can fade out instead of being torn down.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <AmbientBackground />
            <ChatAccessGate>{children}</ChatAccessGate>
        </>
    );
}
