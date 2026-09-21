import { OpenGraphCard } from '@dimensiondev/ui/post-links/OpenGraphCard';

import { Link } from '#/components/Link.js';
import type { OpenGraph } from '#/types/og.js';

interface EmbedProps {
    og: OpenGraph;
    minimized?: boolean;
}

export function Embed({ og, minimized }: EmbedProps) {
    return <OpenGraphCard og={og} minimized={minimized} LinkComponent={Link} />;
}
