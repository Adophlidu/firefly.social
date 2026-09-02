import {
    type SingletonModalOptions,
    type SingletonModalRefCreator,
    useSingletonModal as useSingletonModalBase,
} from '@dimensiondev/singleton-modal/useSingletonModal';
import type { ForwardedRef } from 'react';

import { EVENT_MODAL } from '#/constants/event.js';
import type { ModalEvents } from '#/controllers/dispatchModalEvent.js';

interface SingleModalOptions<OpenProps, CloseProps> extends Omit<
    SingletonModalOptions<OpenProps, CloseProps>,
    'eventName'
> {
    /**
     * Optional modal name for document event support.
     * If provided, the modal will listen to document events for open/close/abort actions.
     */
    name?: keyof ModalEvents;
}

export function useSingletonModal<OpenProps, CloseProps>(
    ref: ForwardedRef<SingletonModalRefCreator<OpenProps, CloseProps>>,
    options: SingleModalOptions<OpenProps, CloseProps> = {},
) {
    const { name, ...rest } = options;
    return useSingletonModalBase(ref, {
        ...rest,
        eventName: name ? `${EVENT_MODAL}:${name}` : undefined,
    });
}
