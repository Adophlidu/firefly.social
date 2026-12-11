import { S3ConvertStatus } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockFireflyFetch } = vi.hoisted(() => ({ mockFireflyFetch: vi.fn() }));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetch: mockFireflyFetch },
}));

vi.mock('#/services/uploadToS3.js', () => ({
    uploadToS3: vi.fn(async () => 'https://media.firefly.land/farcaster/video.mp4'),
}));

vi.mock('@dimensiondev/utils/getVideoMetadata', () => ({
    getVideoMetadata: vi.fn(async () => ({ duration: 10, width: 1280, height: 720 })),
}));

vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn(async () => undefined) }));

const { uploadAndConvertToM3u8 } = await import('#/services/uploadAndConvertToM3u8.js');

const file = new File(['video'], 'video.mp4', { type: 'video/mp4' });

describe('uploadAndConvertToM3u8', () => {
    beforeEach(() => {
        mockFireflyFetch.mockReset();
    });

    it('returns the m3u8 url once the convert job is accepted', async () => {
        mockFireflyFetch
            .mockResolvedValueOnce({
                code: 0,
                data: { m3u8Url: 'https://media.firefly.land/video.m3u8', jobId: 'job' },
            })
            .mockResolvedValueOnce({ code: 0, data: { code: false, jobId: 'job', status: S3ConvertStatus.Submitted } });

        await expect(uploadAndConvertToM3u8(file, 'farcaster')).resolves.toBe('https://media.firefly.land/video.m3u8');
    });

    it('throws a readable error when the convert endpoint answers without data', async () => {
        mockFireflyFetch.mockResolvedValueOnce({ code: 0 });

        await expect(uploadAndConvertToM3u8(file, 'farcaster')).rejects.toThrow(
            'Failed to convert the video. Please try again later.',
        );
        expect(mockFireflyFetch).toHaveBeenCalledTimes(1);
    });

    it('throws when the job status endpoint answers without data', async () => {
        mockFireflyFetch
            .mockResolvedValueOnce({
                code: 0,
                data: { m3u8Url: 'https://media.firefly.land/video.m3u8', jobId: 'job' },
            })
            .mockResolvedValueOnce({ code: 0 });

        await expect(uploadAndConvertToM3u8(file, 'farcaster')).rejects.toThrow('Convert job failed');
    });
});
