import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export interface GachaBuybackSuccessCard {
    tokenId: string | null;
    name: string | null;
    setName: string | null;
    frontImageUrl: string | null;
}

export interface GachaBuybackSuccessModalOpenProps {
    card: GachaBuybackSuccessCard;
    /** `totalAmountInUsdt` of the buyback, 18-decimal USDT base units. */
    amountInUsdt: string;
    /** The formatted price of one more pull of the same quantity, e.g. `$28`. */
    packPriceLabel: string;
}

export interface GachaBuybackSuccessModalCloseResult {
    action: 'done' | 'ripAgain';
}

export type GachaBuybackSuccessModalRefType = SingletonModalRefCreator<
    GachaBuybackSuccessModalOpenProps,
    GachaBuybackSuccessModalCloseResult
>;

export const GachaBuybackSuccessModalRef = new SingletonModal<
    GachaBuybackSuccessModalOpenProps,
    GachaBuybackSuccessModalCloseResult
>();
