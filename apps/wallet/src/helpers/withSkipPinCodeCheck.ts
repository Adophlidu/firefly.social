import { beginPinCodeSkipScope } from '#/helpers/pinCodeSkipScope.js';

export async function withSkipPinCodeCheck<T>(callback: () => Promise<T>): Promise<T> {
    const endScope = beginPinCodeSkipScope();
    try {
        return await callback();
    } finally {
        endScope();
    }
}
