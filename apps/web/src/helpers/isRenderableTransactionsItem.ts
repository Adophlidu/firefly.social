import { Source } from '@dimensiondev/enums';

import { resolveRenderableSwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';

export function isRenderableTransactionsItem(item: TransactionsItem): boolean {
    return item.source !== Source.Swap || resolveRenderableSwapActivityPresentation(item.data) !== null;
}
