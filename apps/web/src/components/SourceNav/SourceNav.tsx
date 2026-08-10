import { SourceNav as GenericSourceNav } from '@dimensiondev/ui/SourceNav';
import type { HTMLProps, JSX } from 'react';

import { Link } from '#/components/Link.js';

type SourceNavProps<T> = {
    sources: T[];
    source: T;
    urlResolver: (source: T) => string;
    nameResolver: (source: T) => string | JSX.Element;
} & HTMLProps<HTMLDivElement>;

export function SourceNav<T>(props: SourceNavProps<T>) {
    return <GenericSourceNav {...props} LinkComponent={Link} />;
}
