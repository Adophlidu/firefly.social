import { notFound, redirect } from 'next/navigation.js';

/**
 * Keep old `/prediction-sports/<entry>` deep links (shared in Slack/docs) alive:
 * the category was split into prediction / sports / snapshot / perps. Mirrors the
 * server-redirect approach already used by `app/[category]/page.tsx`.
 */
const REDIRECTS: Record<string, string> = {
    'active-tag': '/prediction/active-tag',
    'animated-text': '/prediction/animated-text',
    'chart-labels': '/prediction/chart-labels',
    'chart-tooltip': '/prediction/chart-tooltip',
    'countdown-timer': '/prediction/countdown-timer',
    'event-time': '/prediction/event-time',
    'prediction-category-secondary-chip': '/prediction/prediction-category-secondary-chip',
    'prediction-category-vertical-divider': '/prediction/prediction-category-vertical-divider',
    'prediction-event-time-range': '/prediction/prediction-event-time-range',
    'prediction-market-resolution': '/prediction/prediction-market-resolution',
    'prediction-platform-name': '/prediction/prediction-platform-name',
    'penalty-shootout-dots': '/sports/penalty-shootout-dots',
    'sport-score-display': '/sports/sport-score-display',
    'snapshot-choices': '/snapshot/snapshot-choices',
    'perps-metric': '/perps/perps-metric',
};

interface Props {
    params: Promise<{ component: string }>;
}

export default async function LegacyPredictionSportsComponentPage({ params }: Props) {
    const { component } = await params;
    const target = REDIRECTS[component];
    if (!target) notFound();
    redirect(target);
}
