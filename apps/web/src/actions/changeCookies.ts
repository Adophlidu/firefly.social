'use server';
import { Agent, Locale, NODE_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { isValidEnumValue } from '@dimensiondev/utils/isValidEnumValue';
import { cookies } from 'next/headers.js';

import { setupAndActiveI18n } from '#/i18n/server.js';

const COOKIE_MAX_AGE = 365 * 24 * 60 * 60; // 1 year

// Both cookies are read client-side (document.cookie), so they stay non-HttpOnly.
const COOKIE_OPTIONS = {
    path: '/',
    sameSite: 'lax',
    secure: envs.shared.NODE_ENV === NODE_ENV.Production,
    maxAge: COOKIE_MAX_AGE,
} as const;

export async function changeCookies(formData: FormData) {
    const agent_ = formData.get('agent') as string | undefined;
    const locale_ = formData.get('locale') as string | undefined;

    const isValidAgent = agent_ && isValidEnumValue(agent_, Agent);
    const isValidLocale = locale_ && isValidEnumValue(locale_, Locale);

    const agent = isValidAgent ? agent_ : null;
    const locale = isValidLocale ? locale_ : null;

    if (agent) (await cookies()).set('agent', agent, COOKIE_OPTIONS);
    if (locale) {
        await cookies().then((c) => {
            c.set('locale', locale, COOKIE_OPTIONS);
            setupAndActiveI18n(locale as Locale);
        });
    }
}
