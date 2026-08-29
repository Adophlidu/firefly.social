import { Source } from '@dimensiondev/enums';
import type { ReactNode } from 'react';

import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';

// Every /polymarket/event/* route requires a signed-in user.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <LoginRequiredGuard source={Source.Posts} autoPrompt>
            {children}
        </LoginRequiredGuard>
    );
}
