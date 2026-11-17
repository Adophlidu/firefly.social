import type { Metadata } from 'next';

import { Cs2MajorModal } from '#/components/Cs2Major/Cs2MajorModal.js';
import { getEventPageMetadata } from '#/providers/firefly/metadata/getEventPageMetadata.js';

export async function generateMetadata(): Promise<Metadata> {
    return getEventPageMetadata('cs2', '/event/cs2');
}

export default function Page() {
    return <Cs2MajorModal />;
}
