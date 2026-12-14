import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

/** `true` once acknowledged; `false` or `null` when dismissed. */
export type CardsDisclaimerModalCloseResult = boolean | null;

export type CardsDisclaimerModalRefType = SingletonModalRefCreator<void, CardsDisclaimerModalCloseResult>;

export const CardsDisclaimerModalRef = new SingletonModal<void, CardsDisclaimerModalCloseResult>();
