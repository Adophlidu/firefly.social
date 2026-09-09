import { Locale } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { resolveLanguageLocale } from '../resolveLanguageLocale';

describe('resolveLanguageLocale', () => {
    test('falls back to English for an empty or unsupported language', () => {
        expect(resolveLanguageLocale(undefined)).toBe(Locale.en);
        expect(resolveLanguageLocale('')).toBe(Locale.en);
        expect(resolveLanguageLocale('fr-FR')).toBe(Locale.en);
    });

    test('matches on the language prefix, not the exact tag', () => {
        expect(resolveLanguageLocale('en')).toBe(Locale.en);
        expect(resolveLanguageLocale('en-GB')).toBe(Locale.en);
        expect(resolveLanguageLocale('es-419')).toBe(Locale.es);
        expect(resolveLanguageLocale('ja-JP')).toBe(Locale.ja);
        expect(resolveLanguageLocale('ko-KR')).toBe(Locale.ko);
    });

    test('routes the simplified Chinese regions and the Hans script to zh-Hans', () => {
        expect(resolveLanguageLocale('zh')).toBe(Locale.zhHans);
        expect(resolveLanguageLocale('zh-CN')).toBe(Locale.zhHans);
        expect(resolveLanguageLocale('zh-SG')).toBe(Locale.zhHans);
        expect(resolveLanguageLocale('zh-Hans')).toBe(Locale.zhHans);
        expect(resolveLanguageLocale('zh-Hans-CN')).toBe(Locale.zhHans);
    });

    test('routes every other Chinese tag to zh-Hant', () => {
        expect(resolveLanguageLocale('zh-TW')).toBe(Locale.zhHant);
        expect(resolveLanguageLocale('zh-HK')).toBe(Locale.zhHant);
        expect(resolveLanguageLocale('zh-Hant')).toBe(Locale.zhHant);
    });
});
