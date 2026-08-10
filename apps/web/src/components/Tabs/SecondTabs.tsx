import {
    SecondTabs as GenericSecondTabs,
    type SecondTabsProps as GenericSecondTabsProps,
} from '@dimensiondev/ui/SecondTabs';

import { Link } from '#/components/Link.js';

type SecondTabsProps<T extends keyof any> = Omit<GenericSecondTabsProps<T>, 'LinkComponent'>;

export function SecondTabs<T extends keyof any>(props: SecondTabsProps<T>) {
    return <GenericSecondTabs {...props} LinkComponent={Link} />;
}
