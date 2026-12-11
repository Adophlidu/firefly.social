import { S3ConvertStatus } from '@dimensiondev/enums';
import { delay } from '@dimensiondev/utils/delay';
import { UnreachableError } from '@dimensiondev/utils/error';
import { getVideoMetadata } from '@dimensiondev/utils/getVideoMetadata';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { ConvertM3u8Response, ConvertM3u8StatusResponse } from '#/providers/types/Firefly.js';
import { uploadToS3 } from '#/services/uploadToS3.js';
import { settings } from '#/settings/index.js';

async function convertVideoToM3u8(s3Url: string, width: number, height: number, signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/post/convert');
    const response = await fireflySessionHolder.fetch<ConvertM3u8Response>(url, {
        method: 'POST',
        body: JSON.stringify({ file_path: s3Url, width, height }),
        signal,
    });

    // The backend swallows MediaConvert failures and answers `{ code: 0 }` with no data and no error.
    const data: ConvertM3u8Response['data'] = resolveFireflyResponseData(response);
    if (!data?.m3u8Url || !data.jobId) throw new Error('Failed to convert the video. Please try again later.');

    return data;
}

async function waitForConvertJob(jobId: string, signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/post/getconvertStatus', { jobID: jobId });
    const response = await fireflySessionHolder.fetch<ConvertM3u8StatusResponse>(url, { signal });
    const data: ConvertM3u8StatusResponse['data'] = resolveFireflyResponseData(response);
    if (!data) throw new Error('Convert job failed');

    if (data.code) return;

    switch (data.status) {
        case S3ConvertStatus.Submitted:
        case S3ConvertStatus.Complete:
        case S3ConvertStatus.Progressing:
            return;
        case S3ConvertStatus.Canceled:
        case S3ConvertStatus.Error:
        case S3ConvertStatus.StatusUpdate:
            throw new Error('Convert job failed');
        default:
            safeUnreachable(data.status);
            throw new UnreachableError('s3 convert job status', data.status);
    }
}

export async function uploadAndConvertToM3u8(file: File, directory: string, signal?: AbortSignal) {
    const s3Url = await uploadToS3(file, directory);

    const parsedUrl = parseUrl(s3Url);
    if (!parsedUrl) throw new Error('Invalid s3 url');

    const { width, height } = await getVideoMetadata(file);
    const { m3u8Url, jobId } = await convertVideoToM3u8(parsedUrl.pathname, width, height, signal);

    await delay(1500);
    await waitForConvertJob(jobId, signal);

    return m3u8Url;
}
