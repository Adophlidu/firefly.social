/// @vitest-environment jsdom
import { PredictionPlatform, Source } from '@dimensiondev/enums';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { useListenPredictionDeadline } from '#/hooks/prediction/useListenPredictionDeadline.js';

const platform = PredictionPlatform.Polymarket;

describe('useListenPredictionDeadline', () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    test('refreshes an event that is already past its deadline when the page opens', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-08-13T12:00:00.000Z'));
        const refetchQueries = vi.spyOn(queryClient, 'refetchQueries').mockResolvedValue();

        renderHook(() =>
            useListenPredictionDeadline({
                platform,
                slug: 'already-closed',
                endDate: '2026-08-13T11:59:59.000Z',
                disabled: false,
            }),
        );

        expect(refetchQueries).toHaveBeenCalledWith({
            queryKey: [Source.Prediction, 'event', platform, 'already-closed'],
        });
    });

    test('refreshes at the exact deadline', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-08-13T12:00:00.000Z'));
        const refetchQueries = vi.spyOn(queryClient, 'refetchQueries').mockResolvedValue();

        renderHook(() =>
            useListenPredictionDeadline({
                platform,
                slug: 'closing-now',
                endDate: '2026-08-13T12:00:01.000Z',
                disabled: false,
            }),
        );

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(refetchQueries).toHaveBeenCalledTimes(1);
    });

    test('listens again when the event deadline changes', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-08-13T12:00:00.000Z'));
        const refetchQueries = vi.spyOn(queryClient, 'refetchQueries').mockResolvedValue();
        const { rerender } = renderHook(
            ({ slug, endDate }) => useListenPredictionDeadline({ platform, slug, endDate, disabled: false }),
            {
                initialProps: {
                    slug: 'first-event',
                    endDate: '2026-08-13T11:59:59.000Z',
                },
            },
        );

        rerender({ slug: 'second-event', endDate: '2026-08-13T12:00:01.000Z' });
        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(refetchQueries).toHaveBeenCalledTimes(2);
        expect(refetchQueries).toHaveBeenLastCalledWith({
            queryKey: [Source.Prediction, 'event', platform, 'second-event'],
        });
    });
});
