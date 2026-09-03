import { notFound, redirect } from 'next/navigation.js';

/**
 * Keep old `/snap/<entry>` deep links (shared in Slack/docs) alive: the category
 * was folded into "Post Links". Mirrors the server-redirect approach already used
 * by `app/prediction-sports/[component]/page.tsx`.
 */
const REDIRECTS: Record<string, string> = {
    'snap-card': '/post-links/snap-card',
    'accent-colors': '/post-links/accent-colors',
};

interface Props {
    params: Promise<{ component: string }>;
}

export default async function LegacySnapComponentPage({ params }: Props) {
    const { component } = await params;
    const target = REDIRECTS[component];
    if (!target) notFound();
    redirect(target);
}
