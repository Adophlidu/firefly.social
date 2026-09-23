import { describe, expect, it } from 'vitest';

import { isYouTubeUrl } from '../isYouTubeUrl';

describe('isYouTubeUrl', () => {
    it.each([
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'https://youtu.be/dQw4w9WgXcQ',
        'https://youtube.com/shorts/abc_DEF-123',
        'http://www.youtu.be/abc?t=10',
    ])('matches %s', (url) => {
        expect(isYouTubeUrl(url)).toBe(true);
    });

    it.each(['https://vimeo.com/123', 'https://www.youtube.com/channel/UC123', 'not a url'])('rejects %s', (url) => {
        expect(isYouTubeUrl(url)).toBe(false);
    });
});
