'use client';

import { bom } from '@dimensiondev/utils/bom';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';

const ua = bom.navigator?.userAgent;

export const IS_SAFARI = !!(ua?.toLowerCase().includes('safari') && !ua?.toLowerCase().includes('chrome'));
export const IS_APPLE = !!ua?.toLowerCase().includes('apple');
export const IS_FIREFOX = !!ua?.toLowerCase().includes('firefox');
export const IS_ANDROID = !!ua?.toLowerCase().includes('android');

const mobileDevice = getMobileDevice();

// covers iPadOS 13+, whose default Safari UA reports "Macintosh" instead of "iPad"
export const IS_IOS = mobileDevice === 'iOS';
export const IS_MOBILE_DEVICE = mobileDevice !== 'unknown';
