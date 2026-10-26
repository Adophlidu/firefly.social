import { Source } from '@dimensiondev/enums';
import type { FireflyAccountProfile } from '@dimensiondev/types/firefly';
import { Loading } from '@dimensiondev/ui/Loading';
import { useQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';
import { useMemo } from 'react';

import { EditFireflyProfileRouter } from '#/components/EditFireflyProfile/EditFireflyProfileRouter.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { AllConnections } from '#/providers/types/Firefly.js';

export interface EditFireflyProfileModalContentProps {
    profile?: FireflyAccountProfile | null;
    connections?: AllConnections;
    onClose: () => void;
}

export function EditFireflyProfileModalContent({ connections, profile, onClose }: EditFireflyProfileModalContentProps) {
    const identity = useMemo(() => {
        if (!connections) return;
        const sortedConnections = compact([
            ...connections.farcaster.connected.map((x) => ({ source: Source.Farcaster, id: `${x.id}` })),
            ...connections.lens.connected.flatMap((x) => x.lens.map((x) => ({ source: Source.Lens, id: x.id }))),
            ...connections.twitter.connected.map((x) => ({ source: Source.Twitter, id: x.id })),
            ...connections.bsky.connected.map((x) => ({ source: Source.Bsky, id: x.id })),
        ]);
        return sortedConnections[0];
    }, [connections]);

    const { data, isLoading } = useQuery({
        queryKey: ['profile', identity?.source, identity?.id],
        queryFn() {
            if (!identity || !isSocialSource(identity.source)) return;
            return resolveSocialMediaProvider(identity.source).getProfileById(identity.id);
        },
        enabled: !!identity && !profile?.displayName,
    });

    // Loading and loaded states share one min height so the modal doesn't jump.
    if (isLoading) return <Loading className="w-full" minHeight={366} />;

    return (
        <div className="flex min-h-[366px] flex-col">
            <EditFireflyProfileRouter
                profile={
                    profile
                        ? { ...profile, displayName: (profile?.displayName || data?.displayName) ?? null }
                        : undefined
                }
                onClose={onClose}
            />
        </div>
    );
}
