import { Locale } from '@dimensiondev/enums';
import { getDayjsLocaleName } from '@dimensiondev/utils/dayjsLocale';
import { i18n } from '@lingui/core';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration.js';
import relativeTime from 'dayjs/plugin/relativeTime.js';
import utc from 'dayjs/plugin/utc.js';

import { getLocalFromClientCookies } from '#/helpers/getCookies.js';

dayjs.extend(relativeTime);
dayjs.extend(utc);
dayjs.extend(duration);

const SECOND_MS = 1e3;
const MINUTE_MS = 6e4;
const HOUR_MS = 36e5;
const DAY_MS = 864e5;
const YEAR_MS = 31536e6;

interface TwitterFormatStrings {
    now: string;
    seconds: string;
    minutes: string;
    hours: string;
    days: string;
    years: string;
}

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

/**
 * Formats a date as a string in the format used by the application.
 * @param date The date to format.
 * @returns A string in the application date format.
 */
export function formatDate(date?: Date, _format = 'MMMM D, YYYY') {
    return date ? i18n.date(date, { dateStyle: 'medium', timeStyle: 'medium' }) : '';
}

export function getTimeLeft(endDatetime: string | number, startDatetime: string | number = new Date().toISOString()) {
    const timeLeft = dayjs(endDatetime).diff(dayjs(startDatetime));
    if (timeLeft < 0) return;

    const duration = dayjs.duration(timeLeft);

    return {
        days: duration.days(),
        hours: duration.hours(),
        minutes: duration.minutes(),
        seconds: duration.seconds(),
    };
}

export function formatEventTimestamp(date: Date | string | number, format = 'MMM DD, HH:mm') {
    return dayjs(date).utc().format(format);
}

function getLocalizedDayjs(date: Date | string | number, locale: Locale = getLocalFromClientCookies()) {
    return dayjs(date).locale(getDayjsLocaleName(locale));
}

export function getTwitterFormat(date: Date | string | number, locale: Locale = getLocalFromClientCookies()) {
    const localized = getLocalizedDayjs(date, locale);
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

export function formatLocalizedDate(
    date: Date | string | number,
    locale: Locale = getLocalFromClientCookies(),
): string {
    const localizedDate = getLocalizedDayjs(date, locale);
    return locale === Locale.en ? localizedDate.format('MMM DD, YYYY') : localizedDate.format('LL');
}

export function formatLocalizedTime(
    date: Date | string | number,
    locale: Locale = getLocalFromClientCookies(),
): string {
    const localizedDate = getLocalizedDayjs(date, locale);
    return locale === Locale.en ? localizedDate.format('hh:mm A') : localizedDate.format('HH:mm');
}
