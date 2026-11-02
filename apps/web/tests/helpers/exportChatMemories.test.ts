import { describe, expect, it } from 'vitest';

import { buildZipArchive } from '#/helpers/buildZipArchive.js';
import {
    buildChatMemoriesZip,
    buildMemoryExportEntries,
    memoryExportMarkdown,
    memoryExportPath,
} from '#/helpers/exportChatMemories.js';
import type { ChatMemory } from '#/providers/firefly/agent/ChatMemoriesApi.js';

const travel: ChatMemory = {
    key: 'home_airport',
    value: 'PVG',
    category: 'profile',
    tag: 'travel',
    updatedAt: '2026-10-13T00:00:00.000Z',
};

const orphan: ChatMemory = {
    key: 'nickname',
    value: 'Ace',
    category: 'profile',
    tag: null,
    updatedAt: '2026-10-10T00:00:00.000Z',
};

describe('memoryExportPath', () => {
    it('nests tagged memories under category/tag', () => {
        expect(memoryExportPath(travel)).toBe('profile/travel/home_airport.md');
    });

    it('drops the tag segment for untagged memories', () => {
        expect(memoryExportPath(orphan)).toBe('profile/nickname.md');
    });

    it('sanitizes unsafe path characters', () => {
        expect(
            memoryExportPath({
                ...travel,
                key: '../weird/name',
                tag: 'risk/profile',
            }),
        ).toBe('profile/risk_profile/weird_name.md');
    });
});

describe('buildMemoryExportEntries', () => {
    it('writes the trimmed value as markdown and uniquifies paths', () => {
        expect(memoryExportMarkdown(travel)).toBe('PVG\n');
        const entries = buildMemoryExportEntries([travel, { ...travel, value: 'SHA' }, orphan]);
        expect(entries).toEqual([
            { path: 'profile/travel/home_airport.md', content: 'PVG\n' },
            { path: 'profile/travel/home_airport-2.md', content: 'SHA\n' },
            { path: 'profile/nickname.md', content: 'Ace\n' },
        ]);
    });
});

describe('buildChatMemoriesZip', () => {
    it('produces a zip blob whose local headers name the markdown files', () => {
        const blob = buildChatMemoriesZip([travel, orphan]);
        expect(blob.type).toBe('application/zip');
        expect(blob.size).toBeGreaterThan(0);
    });

    it('embeds UTF-8 paths in an uncompressed archive', () => {
        const encoder = new TextEncoder();
        const bytes = buildZipArchive([{ path: 'profile/nickname.md', content: encoder.encode('Ace\n') }]);
        const text = new TextDecoder().decode(bytes);
        expect(text).toContain('profile/nickname.md');
        expect(text).toContain('Ace\n');
        // Local file header signature
        expect(bytes[0]).toBe(0x50);
        expect(bytes[1]).toBe(0x4b);
        expect(bytes[2]).toBe(0x03);
        expect(bytes[3]).toBe(0x04);
    });
});
