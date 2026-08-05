import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { openLoginModalWithGuard } from '@/controllers/openLoginModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '@/helpers/enqueueMessage.js';

export interface UseToggleBookmarkMutationOptions<T> {
    isLoggedIn: boolean;
    openLogin?: () => void;
    getHasBookmarked: (item: T) => boolean;
    mutationFn: (item: T) => Promise<unknown>;
    onSuccess?: (item: T) => Promise<unknown> | unknown;
    successMessages: { add: ReactNode; remove: ReactNode };
    errorMessages: { add: ReactNode; remove: ReactNode };
}

export function useToggleBookmarkMutation<T>({
    isLoggedIn,
    openLogin = openLoginModalWithGuard,
    getHasBookmarked,
    mutationFn,
    onSuccess,
    successMessages,
    errorMessages,
}: UseToggleBookmarkMutationOptions<T>) {
    return useMutation({
        mutationFn: async (item: T) => {
            if (!isLoggedIn) {
                openLogin();
                return;
            }

            const hasBookmarked = getHasBookmarked(item);
            try {
                const result = await mutationFn(item);
                enqueueSuccessMessage(hasBookmarked ? successMessages.remove : successMessages.add);
                return result;
            } catch (error) {
                enqueueMessageFromError(error, hasBookmarked ? errorMessages.remove : errorMessages.add);
                throw error;
            }
        },
        onSuccess: (_, item) => onSuccess?.(item),
    });
}
