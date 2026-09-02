import type { SocialSource } from '@dimensiondev/enums';
import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type { Account } from '#/providers/types/Account.js';

export interface SignupModalOpenProps {
    source: SocialSource;
}

export type SignupModalCloseProps = {
    account: Account;
} | void;

export type SignupModalRefType = SingletonModalRefCreator<SignupModalOpenProps, SignupModalCloseProps>;

export const SignupModalRef = new SingletonModal<SignupModalOpenProps, SignupModalCloseProps>();
