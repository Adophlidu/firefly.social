'use client';

import { createContext, useContext } from 'react';

import type { YearReviewResult } from '#/app/wrapped-2026/services/yearReview.js';

export interface WrappedProfile {
    username: string;
    avatarUrl: string | null;
}

export interface WrappedData {
    review: YearReviewResult;
    profile: WrappedProfile;
}

export const WrappedDataContext = createContext<WrappedData | null>(null);

/** The finished year review. Only the slides after the cover read it, and they render once it is done. */
export function useWrappedData() {
    const data = useContext(WrappedDataContext);
    if (!data) throw new Error('useWrappedData is used outside WrappedDataContext');
    return data;
}
