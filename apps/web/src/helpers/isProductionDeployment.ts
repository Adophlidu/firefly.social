/**
 * Next inlines `NEXT_PUBLIC_VERCEL_ENV`, so a production build folds this to false and
 * drops the other branch. Preview and local dev stay on. `NODE_ENV` is `production` for both.
 */
export const developerListFixturesEnabled = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production';
