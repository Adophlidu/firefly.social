import { SingletonModal, type SingletonModalRefCreator } from '#/libs/SingletonModal.js';

import type { VerifiedAddressModalProps } from '#/modals/VerifiedAddressModal/VerifiedAddressModalContent.js';

export type { VerifiedAddressModalProps };

export type VerifiedAddressModalCloseProps = void;

export type VerifiedAddressModalRefType = SingletonModalRefCreator<VerifiedAddressModalProps>;

export const VerifiedAddressModalRef = new SingletonModal<
    VerifiedAddressModalProps,
    VerifiedAddressModalCloseProps
>();
