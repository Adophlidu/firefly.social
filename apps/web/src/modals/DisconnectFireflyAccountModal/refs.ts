import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type { Account } from '#/providers/types/Account.js';

export interface DisconnectFireflyAccountModalProps {
    account: Pick<Account, 'profile' | 'origin'>;
}

export type DisconnectFireflyAccountModalRefType = SingletonModalRefCreator<DisconnectFireflyAccountModalProps>;

export const DisconnectFireflyAccountModalRef = new SingletonModal<DisconnectFireflyAccountModalProps>();
