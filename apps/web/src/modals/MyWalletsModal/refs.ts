import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export type MyWalletsModalOpenProps = void;

export type MyWalletsModalCloseProps = void;

export type MyWalletsModalRefType = SingletonModalRefCreator;

export const MyWalletsModalRef = new SingletonModal<MyWalletsModalOpenProps, MyWalletsModalCloseProps>();
