import { Source } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';

import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';

type Props = LayoutProps<{ hash: string; chain_id: string }>;

// Every /tx/* route requires a signed-in user.
export default async function TxPageLayout(props: Props) {
    return (
        <LoginRequiredGuard source={Source.Posts} autoPrompt>
            {props.children}
        </LoginRequiredGuard>
    );
}
