'use client';

import { isUnauthorizedError } from '@dimensiondev/campaign/app/fireflyApi';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useEffect, useState } from 'react';

import { campaign, useAccountQuerySync, useLoginState } from '#/app/wrapped-2026/campaign.js';
import { browserTimeZone } from '#/app/wrapped-2026/helpers/browserTimeZone.js';
import { createYearReview, fetchYearReview, type YearReviewJob } from '#/app/wrapped-2026/services/yearReview.js';

const YEAR_REVIEW_QUERY_KEY = [...campaign.accountQueryKey, 'year-review'];

function isSettled(job: YearReviewJob | undefined) {
    return job?.status === 'done' || job?.status === 'failed';
}

/** A job still running after this is treated as failed, so the page offers "Try again" instead of polling forever. */
const POLL_LIMIT_MS = 3 * 60 * 1000;

/** Poll faster when the server expects to finish soon, never hammer it. */
function pollInterval(job: YearReviewJob | undefined) {
    if (!job || isSettled(job)) return false;
    return Math.min(5_000, Math.max(2_000, (job.estimated_seconds * 1000) / 5));
}

/**
 * Creates the year review job once signed in, then polls it until `done` or `failed`.
 * `retry` posts again, which starts a new job after a failure.
 */
export function useYearReview() {
    const locale = useLocale();
    const timeZone = browserTimeZone();
    const loginState = useLoginState();
    const token = loginState.data;
    const [attempt, setAttempt] = useState(0);

    useAccountQuerySync(token);

    const created = useQuery({
        queryKey: [...YEAR_REVIEW_QUERY_KEY, 'create', locale, timeZone, attempt],
        enabled: !!token,
        // The server returns the running job again, so a repeated POST is harmless, but there is no need for one.
        staleTime: Infinity,
        refetchOnWindowFocus: false,
        retry: 1,
        queryFn: ({ signal }) => createYearReview(locale, timeZone, signal),
    });

    const jobId = created.data?.job_id;
    const [timedOutAttempt, setTimedOutAttempt] = useState<number | null>(null);
    const timedOut = timedOutAttempt === attempt;
    const polled = useQuery({
        queryKey: [...YEAR_REVIEW_QUERY_KEY, 'job', jobId],
        enabled: !!jobId && !isSettled(created.data) && !timedOut,
        refetchOnWindowFocus: false,
        queryFn: ({ signal }) => fetchYearReview(jobId!, signal),
        refetchInterval: (query) => pollInterval(query.state.data ?? created.data),
    });

    // A failed poll keeps the last good `data`, so the newest job is the one that is settled, else the poll.
    const job = isSettled(created.data) ? created.data : (polled.data ?? created.data);
    const error = created.error ?? (polled.data ? null : polled.error);
    const running = !!jobId && !isSettled(job);
    // A 401 the token refresh could not fix: the session is gone, so offer sign-in rather than "Try again".
    const expired = isUnauthorizedError(created.error) || isUnauthorizedError(polled.error);

    useEffect(() => {
        if (!running) return;
        const timer = setTimeout(() => setTimedOutAttempt(attempt), POLL_LIMIT_MS);
        return () => clearTimeout(timer);
    }, [running, attempt]);

    return {
        signedIn: token === undefined ? undefined : !!token && !expired,
        job,
        result: job?.status === 'done' ? job.result : null,
        failed: !expired && (job?.status === 'failed' || !!error || (running && timedOut)),
        step: job?.step ?? null,
        estimatedSeconds: job?.estimated_seconds ?? null,
        timeZone: job?.time_zone ?? timeZone,
        retry: () => setAttempt((value) => value + 1),
    };
}
