import { createFileRoute } from '@tanstack/react-router';

import { SwapPage } from '#/components/SwapUI/SwapPage.js';

export const Route = createFileRoute('/swap/')({
    component: SwapPage,
});
