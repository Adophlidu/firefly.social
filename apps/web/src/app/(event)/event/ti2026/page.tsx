import type { Metadata } from 'next';

import { DotaModal } from '#/components/Dota/DotaModal.js';
import { getEventPageMetadata } from '#/providers/firefly/metadata/getEventPageMetadata.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    return getEventPageMetadata('ti2026', '/event/ti2026');
}

export default async function Page() {
    return <DotaModal />;
}
