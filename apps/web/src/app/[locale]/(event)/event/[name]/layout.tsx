import type { LayoutProps } from '@dimensiondev/types';

import { ActivityProvider } from '#/components/Activity/ActivityContext.js';

// Shared Event chrome reads pathname while dynamic name params are unresolved.
// Allow only this detail segment to block; keep the static /events shell unchanged.
export const instant = false;

interface Props extends LayoutProps<{ name: string }> {}

export default async function Layout(props: Props) {
    const { name } = await props.params;
    return <ActivityProvider name={name}>{props.children}</ActivityProvider>;
}
