import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export type DownloadMobileAppModalRefType = SingletonModalRefCreator;

export const DownloadMobileAppModalRef = new SingletonModal();
