import { describe, expect, it } from 'vitest';

import { getLocaleFromRequest } from '#/helpers/getCookies.js';

function request(headers: Record<string, string>) {
    return new Request('https://firefly.social/wallet-iframe', { headers });
}

describe('getLocaleFromRequest', () => {
    it('prefers a supported locale cookie', () => {
        expect(getLocaleFromRequest(request({ cookie: 'locale=zh-Hans; other=1' }))).toBe('zh-Hans');
        expect(getLocaleFromRequest(request({ cookie: 'other=1; locale=zh-Hant' }))).toBe('zh-Hant');
    });

    it('ignores an unsupported cookie value and falls through to Accept-Language', () => {
        expect(getLocaleFromRequest(request({ cookie: 'locale=pt-BR', 'accept-language': 'ja' }))).toBe('ja');
    });

    it('maps the first Accept-Language entry onto a supported locale', () => {
        expect(getLocaleFromRequest(request({ 'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8' }))).toBe('zh-Hans');
        expect(getLocaleFromRequest(request({ 'accept-language': 'en-US,en;q=0.9' }))).toBe('en');
    });

    it('strips the ;q= weight before matching the tag', () => {
        // 'zh-CN;q=0.9' would fall through to zh-Hant if the weight were kept.
        expect(getLocaleFromRequest(request({ 'accept-language': 'zh-CN;q=0.9' }))).toBe('zh-Hans');
        expect(getLocaleFromRequest(request({ 'accept-language': 'zh-TW;q=1.0,zh;q=0.8' }))).toBe('zh-Hant');
    });

    it('defaults to English with neither cookie nor Accept-Language', () => {
        expect(getLocaleFromRequest(request({}))).toBe('en');
        expect(getLocaleFromRequest(request({ 'accept-language': 'fr-FR,fr;q=0.9' }))).toBe('en');
    });
});
