import { PureLink as GenericPureLink } from '@dimensiondev/ui/PureLink';
import { memo } from 'react';

import { Link } from '#/components/Link.js';

interface PureLinkProps {
    url: string;
    title?: string | null;
    description?: string | null;
    className?: string;
}

export const PureLink = memo<PureLinkProps>(function PureLink(props) {
    return <GenericPureLink {...props} LinkComponent={Link} />;
});
