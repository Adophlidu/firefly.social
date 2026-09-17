import { RestrictionType } from '@dimensiondev/enums';

export interface LensPostRules {
    required: Array<{
        followersOnlyRule: {
            repliesRestricted: boolean;
        };
    }>;
}

export function formatLensPostRules(restrictions?: RestrictionType[]): LensPostRules | undefined {
    const followersOnly = restrictions?.includes(RestrictionType.YouFollower);
    if (!followersOnly) return;

    return {
        required: [
            {
                followersOnlyRule: {
                    repliesRestricted: true,
                },
            },
        ],
    };
}
