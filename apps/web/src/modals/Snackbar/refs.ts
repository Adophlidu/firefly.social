import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';
import type { OptionsObject, SnackbarKey, SnackbarMessage } from '@dimensiondev/ui/Snackbar';

export type SnackbarOpenProps =
    | {
          message: SnackbarMessage;
          options?: OptionsObject;
      }
    | SnackbarMessage;

export interface SnackbarCloseProps {
    key?: SnackbarKey;
}

export type SnackbarRefType = SingletonModalRefCreator<SnackbarOpenProps, SnackbarCloseProps>;

export const SnackbarRef = new SingletonModal<SnackbarOpenProps, SnackbarCloseProps>();
