import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type { VerifiedAddressModalProps } from '#/modals/VerifiedAddressModal/VerifiedAddressModalContent.js';

export type { VerifiedAddressModalProps };

export type VerifiedAddressModalCloseProps = void;

export type VerifiedAddressModalRefType = SingletonModalRefCreator<VerifiedAddressModalProps>;

export const VerifiedAddressModalRef = new SingletonModal<
    VerifiedAddressModalProps,
    VerifiedAddressModalCloseProps
>();
