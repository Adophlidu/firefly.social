'use client';

import {
    SolidTabs as GenericSolidTabs,
    type SolidTabsProps as GenericSolidTabsProps,
} from '@dimensiondev/ui/SolidTabs';

import { Link } from '#/components/Link.js';

type SolidTabsProps<T> = Omit<GenericSolidTabsProps<T>, 'LinkComponent'> & {
    LinkComponent?: GenericSolidTabsProps<T>['LinkComponent'];
};

export function SolidTabs<T = unknown>({ LinkComponent = Link, ...props }: SolidTabsProps<T>) {
    return <GenericSolidTabs {...props} LinkComponent={LinkComponent} />;
}
