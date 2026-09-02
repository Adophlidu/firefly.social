import { redirect } from 'next/navigation.js';

/**
 * The old "Prediction & Sports" category was split into prediction / sports /
 * snapshot / perps. Send the bare legacy category URL to the first entry of the
 * prediction section so old bookmarked/shared links keep landing on real content.
 */
export default function LegacyPredictionSportsPage() {
    redirect('/prediction/active-tag');
}
