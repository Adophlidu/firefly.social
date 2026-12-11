import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type { PerpsWeeklyRecap } from '#/helpers/perps/buildPerpsWeeklyRecap.js';

export interface PerpsWeeklyRecapModalOpenProps {
    /** The trader whose week is recapped: the signed-in user's perps address. */
    address: string;
    /** A recap to show instead of fetching one (the development console hook). */
    recap?: PerpsWeeklyRecap;
}

export type PerpsWeeklyRecapModalCloseProps = void;

export type PerpsWeeklyRecapModalRefType = SingletonModalRefCreator<PerpsWeeklyRecapModalOpenProps>;

export const PerpsWeeklyRecapModalRef = new SingletonModal<
    PerpsWeeklyRecapModalOpenProps,
    PerpsWeeklyRecapModalCloseProps
>();
