import { Locale } from '@dimensiondev/enums';
import { getDayjsLocaleName } from '@dimensiondev/utils/dayjsLocale';
import { i18n } from '@lingui/core';
import dayjs from 'dayjs';

import { resolveLocale } from '#/i18n/core.js';

interface TwitterFormatStrings {
    now: string;
    seconds: string;
    minutes: string;
    hours: string;
    days: string;
    years: string;
}

const SECOND_MS = 1e3;
const MINUTE_MS = 6e4;
const HOUR_MS = 36e5;
const DAY_MS = 864e5;
const YEAR_MS = 31536e6;

// Kept verbatim from apps/web's helpers/formatTimestamp.ts so a conversation timestamp reads the
// same on both surfaces. Not shared: apps/web resolves the locale from a cookie helper, while this
// app already has an activated Lingui instance to read it from.
const twitterFormats: Record<Locale, TwitterFormatStrings> = {
    [Locale.en]: { now: 'Now', seconds: '%ds', minutes: '%dm', hours: '%dh', days: 'MMM D', years: 'MMM D, YYYY' },
    [Locale.es]: { now: 'Ahora', seconds: '%ds', minutes: '%dmin', hours: '%dh', days: 'D MMM.', years: 'D MMM. YYYY' },
    [Locale.ja]: {
        now: '今',
        seconds: '%d秒',
        minutes: '%d分',
        hours: '%d時間',
        days: 'M月D日',
        years: 'YYYY年M月D日',
    },
    [Locale.ko]: {
        now: '지금',
        seconds: '%d초',
        minutes: '%d분',
        hours: '%d시간',
        days: 'M월 D일',
        years: 'YYYY년 M월 D일',
    },
    [Locale.zhHans]: {
        now: '刚刚',
        seconds: '%d秒',
        minutes: '%d分钟',
        hours: '%d小时',
        days: 'M月D日',
        years: 'YYYY年M月D日',
    },
    [Locale.zhHant]: {
        now: '剛剛',
        seconds: '%d秒',
        minutes: '%d分鐘',
        hours: '%d小時',
        days: 'M月D日',
        years: 'YYYY年M月D日',
    },
};

/** The locale the app activated at boot; `en` before `loadActiveI18n` has run (tests, tooling). */
function getActiveLocale(): Locale {
    return resolveLocale(i18n.locale || undefined);
}

/**
 * Twitter-style relative timestamp: `Now`, `42s`, `9m`, `3h`, then a calendar date once a day has
 * passed and a dated year past twelve months.
 */
export function getTwitterFormat(date: Date | string | number, locale: Locale = getActiveLocale()) {
    const localized = dayjs(date).locale(getDayjsLocaleName(locale));
    if (!localized.isValid()) return '';

    const formats = twitterFormats[locale] ?? twitterFormats[Locale.en];
    const diff = Math.abs(localized.diff(new Date()));

    if (diff <= SECOND_MS) return formats.now;
    if (diff < MINUTE_MS) return formats.seconds.replace('%d', String(Math.floor(diff / SECOND_MS)));
    if (diff < HOUR_MS) return formats.minutes.replace('%d', String(Math.floor(diff / MINUTE_MS)));
    if (diff < DAY_MS) return formats.hours.replace('%d', String(Math.floor(diff / HOUR_MS)));
    if (diff < YEAR_MS) return localized.format(formats.days);
    return localized.format(formats.years);
}
