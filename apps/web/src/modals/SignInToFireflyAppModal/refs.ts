import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export type SignInToFireflyAppModalRefType = SingletonModalRefCreator;

export const SignInToFireflyAppModalRef = new SingletonModal();
