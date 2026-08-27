import type { SocialSource } from '@dimensiondev/enums';

import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { setProfileActionStatus } from '#/decorators/setProfileActionStatus.js';
import type { Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

const METHODS_BE_OVERRIDDEN = ['muteProfile', 'unmuteProfile'] as const;

export function SetQueryDataForMuteProfile(source: SocialSource) {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        for (const key of METHODS_BE_OVERRIDDEN) {
            const method = target.prototype[key];
            if (typeof method !== 'function') continue;
            overrideProviderMethod(target, key, (original) => {
                const m = original as (profileId: string) => Promise<boolean>;
                return async (profileId: string) => {
                    const status = key === 'muteProfile';
                    try {
                        const result = await m.call(target.prototype, profileId);
                        if (!result) {
                            setProfileActionStatus(source, profileId, !status, 'mute');
                            return false;
                        }
                        setProfileActionStatus(source, profileId, status, 'mute');
                        return result;
                    } catch (error) {
                        setProfileActionStatus(source, profileId, !status, 'mute');
                        throw error;
                    }
                };
            });
        }

        return target;
    };
}
