import {
    ConditionalLink as GenericConditionalLink,
    type ConditionalLinkProps as GenericConditionalLinkProps,
} from '@dimensiondev/ui/ConditionalLink';

import { Link } from '#/components/Link.js';

type ConditionalLinkProps = Omit<GenericConditionalLinkProps, 'LinkComponent'>;

export function ConditionalLink(props: ConditionalLinkProps) {
    return <GenericConditionalLink {...props} LinkComponent={Link} />;
}
