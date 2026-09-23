import { Locale } from '@dimensiondev/enums';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';
import { describe, expect, it } from 'vitest';

import { resolveLocale } from '#/i18n/core.js';

describe('resolveLanguageLocale', () => {
    it('narrows a regional browser tag to a supported catalog', () => {
        expect(resolveLanguageLocale('en-US')).toBe(Locale.en);
        expect(resolveLanguageLocale('es-419')).toBe(Locale.es);
        expect(resolveLanguageLocale('ja-JP')).toBe(Locale.ja);
        expect(resolveLanguageLocale('ko-KR')).toBe(Locale.ko);
    });

    it('treats only zh / zh-CN / zh-SG / zh-Hans* as Simplified', () => {
        expect(resolveLanguageLocale('zh')).toBe(Locale.zhHans);
        expect(resolveLanguageLocale('zh-CN')).toBe(Locale.zhHans);
        expect(resolveLanguageLocale('zh-SG')).toBe(Locale.zhHans);
        expect(resolveLanguageLocale('zh-Hans-CN')).toBe(Locale.zhHans);
    });

    it('treats every other zh tag as Traditional', () => {
        expect(resolveLanguageLocale('zh-TW')).toBe(Locale.zhHant);
        expect(resolveLanguageLocale('zh-HK')).toBe(Locale.zhHant);
        expect(resolveLanguageLocale('zh-MO')).toBe(Locale.zhHant);
        expect(resolveLanguageLocale('zh-Hant-HK')).toBe(Locale.zhHant);
        // Lowercased script subtag does not match the case-sensitive zh-Hans prefix.
        expect(resolveLanguageLocale('zh-hant')).toBe(Locale.zhHant);
    });

    it('falls back to English for unknown or missing languages', () => {
        expect(resolveLanguageLocale(undefined)).toBe(Locale.en);
        expect(resolveLanguageLocale('de')).toBe(Locale.en);
    });
});

describe('resolveLocale', () => {
    it('passes through an exact supported locale', () => {
        expect(resolveLocale('ja')).toBe(Locale.ja);
        expect(resolveLocale('zh-Hant')).toBe(Locale.zhHant);
        expect(resolveLocale('zh-Hans')).toBe(Locale.zhHans);
    });

    it('falls back to language matching for anything else', () => {
        expect(resolveLocale('zh-HK')).toBe(Locale.zhHant);
        expect(resolveLocale('en-GB')).toBe(Locale.en);
        expect(resolveLocale(undefined)).toBe(Locale.en);
    });
});
