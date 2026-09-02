import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export type CreateFireflyAccountGuideModalOpenProps = void;

export type CreateFireflyAccountGuideModalCloseProps = void;

export type CreateFireflyAccountGuideModalRefType = SingletonModalRefCreator;

export const CreateFireflyAccountGuideModalRef = new SingletonModal<
    CreateFireflyAccountGuideModalOpenProps,
    CreateFireflyAccountGuideModalCloseProps
>();
