import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { Loading } from '@dimensiondev/ui/Loading';
import { Section } from '@dimensiondev/ui/Section';

export default function TokenSidebarLoading() {
    return (
        <div className="flex flex-col pb-6">
            <Section title="Advertisement" className="mt-[26px]">
                <AdvertisementSkeleton />
            </Section>
            <Loading minHeight={387} className="mt-6" />
        </div>
    );
}
