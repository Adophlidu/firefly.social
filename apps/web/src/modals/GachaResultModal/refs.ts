import type { GachaQuantity } from '@dimensiondev/renaiss/constants';
import type { CardPack, GachaPullDraw } from '@dimensiondev/renaiss/types';
import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export interface GachaResultModalOpenProps {
    pack: CardPack;
    quantity: GachaQuantity;
    draws: GachaPullDraw[];
    /** The hosted EOA whose buyback offers are matched against the draws. */
    accountAddress: string | null;
}

export interface GachaResultModalCloseResult {
    action: 'done' | 'ripAgain';
}

export type GachaResultModalRefType = SingletonModalRefCreator<GachaResultModalOpenProps, GachaResultModalCloseResult>;

export const GachaResultModalRef = new SingletonModal<GachaResultModalOpenProps, GachaResultModalCloseResult>();
