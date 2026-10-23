import type { Metadata } from 'next';

import { LolWorldsModal } from '#/components/LolWorlds/LolWorldsModal.js';
import { getEventPageMetadata } from '#/providers/firefly/metadata/getEventPageMetadata.js';

export async function generateMetadata(): Promise<Metadata> {
    return getEventPageMetadata('lol-worlds', '/event/lol-worlds');
}

export default function Page() {
    return <LolWorldsModal />;
}
