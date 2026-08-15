import { Source } from '@dimensiondev/enums';

export function resolveProfileMutedViewerSource(source: Source) {
    return source === Source.Bsky || source === Source.Twitter ? source : Source.Firefly;
}

export function createProfileMutedQueryKey(source: Source, profileId: string, viewerProfileId?: string | number) {
    return ['profile-is-muted', source, profileId, viewerProfileId] as const;
}
