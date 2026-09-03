import { OpenGraphCard } from '@dimensiondev/ui/post-links/OpenGraphCard';

import { Link } from '#/components/Link.js';
import type { OpenGraph } from '#/types/og.js';

interface EmbedProps {
    og: OpenGraph;
}

export function Embed({ og }: EmbedProps) {
    return <OpenGraphCard og={og} LinkComponent={Link} />;
}
