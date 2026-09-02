import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export type SignInWithFireflyAppModalRefType = SingletonModalRefCreator;

export const SignInWithFireflyAppModalRef = new SingletonModal();
