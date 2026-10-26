import { describe, expect, test } from 'vitest';

import { LENS_GLOBAL_NAMESPACE } from '#/constants/lens.js';
import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';
import { formatLensRouteId, parseLensRouteId } from '#/helpers/lensRouteId.js';

const CUSTOM_NAMESPACE = '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa';

describe('isCustomLensNamespace', () => {
    test('treats empty, malformed and global namespaces as global', () => {
        expect(isCustomLensNamespace(undefined)).toBe(false);
        expect(isCustomLensNamespace('')).toBe(false);
        expect(isCustomLensNamespace('smol_universe_test')).toBe(false);
        expect(isCustomLensNamespace(LENS_GLOBAL_NAMESPACE)).toBe(false);
        expect(isCustomLensNamespace(LENS_GLOBAL_NAMESPACE.toLowerCase())).toBe(false);
    });

    test('detects a custom namespace', () => {
        expect(isCustomLensNamespace(CUSTOM_NAMESPACE)).toBe(true);
        expect(isCustomLensNamespace(CUSTOM_NAMESPACE.toLowerCase())).toBe(true);
    });
});

describe('lensRouteId', () => {
    test('keeps global handles as is', () => {
        expect(formatLensRouteId('foo')).toBe('foo');
        expect(formatLensRouteId('foo', LENS_GLOBAL_NAMESPACE)).toBe('foo');
        expect(parseLensRouteId('foo')).toEqual({ handle: 'foo' });
    });

    test('round-trips a custom namespace', () => {
        const id = formatLensRouteId('smol_____0xjavi_3', CUSTOM_NAMESPACE);
        expect(id).toBe(`smol_____0xjavi_3:${CUSTOM_NAMESPACE}`);
        expect(parseLensRouteId(id)).toEqual({ handle: 'smol_____0xjavi_3', namespace: CUSTOM_NAMESPACE });
    });

    test('accepts a percent-encoded separator', () => {
        expect(parseLensRouteId(`foo%3A${CUSTOM_NAMESPACE}`)).toEqual({ handle: 'foo', namespace: CUSTOM_NAMESPACE });
    });

    test('ignores a malformed or global namespace suffix', () => {
        expect(parseLensRouteId('foo:bar')).toEqual({ handle: 'foo:bar' });
        expect(parseLensRouteId(`:${CUSTOM_NAMESPACE}`)).toEqual({ handle: `:${CUSTOM_NAMESPACE}` });
        expect(parseLensRouteId(`foo:${LENS_GLOBAL_NAMESPACE}`)).toEqual({ handle: 'foo' });
    });
});
