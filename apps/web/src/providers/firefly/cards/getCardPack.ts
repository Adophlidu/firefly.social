import type { CardPackDetail } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

export function getCardPack(slug: string) {
    return renaissGet<CardPackDetail>('gacha/packs/:slug', { slug });
}
