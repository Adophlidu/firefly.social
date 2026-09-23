import { Locale } from '@dimensiondev/enums';
import { i18n as i18nCore } from '@lingui/core';
import { describe, expect, it, vi } from 'vitest';

import { activateI18n } from '../src/activateI18n.js';
import { createCatalogLoader } from '../src/createCatalogLoader.js';
import { createI18nInstance } from '../src/createI18nInstance.js';
import { createI18nInstances } from '../src/createI18nInstances.js';
import { resolveLocale } from '../src/resolveLocale.js';

const catalog = (hello: string) => ({ hello });

describe('createI18nInstance', () => {
    it('activates the locale with only its own catalog', () => {
        const i18n = createI18nInstance(Locale.ja, catalog('こんにちは'));
        expect(i18n.locale).toBe(Locale.ja);
        expect(i18n.locales).toEqual([Locale.ja]);
        expect(i18n._('hello')).toBe('こんにちは');
    });
});

describe('activateI18n', () => {
    it('activates the core singleton with the instance messages', () => {
        const i18n = createI18nInstance(Locale.es, catalog('hola'));
        expect(activateI18n(Locale.es, i18n)).toBe(i18n);
        expect(i18nCore.locale).toBe(Locale.es);
        expect(i18nCore._('hello')).toBe('hola');
    });
});

describe('createCatalogLoader', () => {
    it('loads each locale once and returns a stable promise', async () => {
        const en = vi.fn(async () => ({ messages: catalog('hello') }));
        const ko = vi.fn(async () => ({ messages: catalog('안녕') }));
        const load = createCatalogLoader({
            [Locale.en]: en,
            [Locale.es]: en,
            [Locale.ja]: en,
            [Locale.ko]: ko,
            [Locale.zhHans]: en,
            [Locale.zhHant]: en,
        });

        const first = load(Locale.ko);
        expect(load(Locale.ko)).toBe(first);
        expect((await first)._('hello')).toBe('안녕');
        expect(ko).toHaveBeenCalledTimes(1);
        expect(en).not.toHaveBeenCalled();
    });
});

describe('createI18nInstances', () => {
    it('creates one instance per catalog', () => {
        const instances = createI18nInstances({
            [Locale.en]: catalog('hello'),
            [Locale.es]: catalog('hola'),
            [Locale.ja]: catalog('こんにちは'),
            [Locale.ko]: catalog('안녕'),
            [Locale.zhHans]: catalog('你好'),
            [Locale.zhHant]: catalog('你好'),
        });
        expect(instances[Locale.es].locale).toBe(Locale.es);
        expect(instances[Locale.zhHans]._('hello')).toBe('你好');
    });
});

describe('resolveLocale', () => {
    it('keeps supported locales and falls back to English', () => {
        expect(resolveLocale(Locale.zhHant)).toBe(Locale.zhHant);
        expect(resolveLocale('fr')).toBe(Locale.en);
        expect(resolveLocale(undefined)).toBe(Locale.en);
    });
});
