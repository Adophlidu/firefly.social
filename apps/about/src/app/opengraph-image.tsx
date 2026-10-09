import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ImageResponse } from 'next/og.js';

export const runtime = 'nodejs';
export const alt = 'Firefly — the everything app for Web3 natives';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
// No dynamic data is read here, so this route is statically generated at
// build time and served from cache indefinitely.
export const revalidate = false;

const assetsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'opengraph-image-assets');

async function loadAsset(filename: string) {
    return readFile(path.join(assetsDir, filename));
}

// Geometry of the display cut-out inside the iPhone frame asset (mirrors
// SCREEN in components/HomePage/PhonePreview.tsx, whose source is the same
// 465x945 frame).
const FRAME_ASPECT = 945 / 465;
const SCREEN_TOP_PCT = 0.02241;
const SCREEN_LEFT_PCT = 0.052373;
const SCREEN_WIDTH_PCT = 0.894897;
const SCREEN_HEIGHT_PCT = 0.954643;
const SCREEN_RADIUS_X_PCT = 0.142493;
const SCREEN_RADIUS_Y_PCT = 0.065728;

export default async function Image() {
    const [bold, iphoneFrame, screenshot, logo] = await Promise.all([
        loadAsset('SpaceGrotesk-700.woff'),
        loadAsset('iphone-frame.png'),
        loadAsset('phone-screenshot.png'),
        loadAsset('firefly-mark.png'),
    ]);

    const iphoneFrameSrc = `data:image/png;base64,${iphoneFrame.toString('base64')}`;
    const screenshotSrc = `data:image/png;base64,${screenshot.toString('base64')}`;
    const logoSrc = `data:image/png;base64,${logo.toString('base64')}`;

    const PHONE_W = 400;
    const PHONE_H = Math.round(PHONE_W * FRAME_ASPECT);
    // Top-aligned with a small margin so the notch/status bar stays fully in
    // frame; kept fully inside the canvas horizontally (no right-edge clip)
    // and cropped at the bottom by the canvas + the fade overlay ("half body").
    const PHONE_TOP = 48;
    const PHONE_LEFT = size.width - PHONE_W - 80;

    const screen = {
        top: SCREEN_TOP_PCT * PHONE_H,
        left: SCREEN_LEFT_PCT * PHONE_W,
        width: SCREEN_WIDTH_PCT * PHONE_W,
        height: SCREEN_HEIGHT_PCT * PHONE_H,
        radius: `${SCREEN_RADIUS_X_PCT * PHONE_W}px / ${SCREEN_RADIUS_Y_PCT * PHONE_H}px`,
    };

    return new ImageResponse(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                position: 'relative',
                overflow: 'hidden',
                background: '#08050f',
                fontFamily: 'Space Grotesk',
            }}
        >
            {/* base vertical wash, matches the site's hero gradient */}
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    background: 'linear-gradient(160deg, #140e28 0%, #0c081a 45%, #08050f 100%)',
                }}
            />
            {/* drifting glow — pink, top left */}
            <div
                style={{
                    position: 'absolute',
                    top: '-22%',
                    left: '-10%',
                    width: 620,
                    height: 620,
                    display: 'flex',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(232,75,214,0.38) 0%, rgba(232,75,214,0) 65%)',
                }}
            />
            {/* drifting glow — purple, bottom, behind the phone */}
            <div
                style={{
                    position: 'absolute',
                    bottom: '-30%',
                    right: '-8%',
                    width: 760,
                    height: 760,
                    display: 'flex',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(91,75,255,0.4) 0%, rgba(91,75,255,0) 66%)',
                }}
            />

            {/* left: logo + slogan */}
            <div
                style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    width: 700,
                    height: '100%',
                    padding: '0 0 0 76px',
                }}
            >
                <img src={logoSrc} width={252} height={80} style={{ objectFit: 'contain' }} />

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        marginTop: 44,
                        fontSize: 46,
                        fontWeight: 700,
                        lineHeight: 1.25,
                        letterSpacing: '-0.02em',
                        color: '#f5f2fb',
                    }}
                >
                    <div style={{ display: 'flex' }}>Everything app</div>
                    <div style={{ display: 'flex' }}>
                        <div style={{ display: 'flex', marginRight: 14 }}>for</div>
                        <div
                            style={{
                                display: 'flex',
                                backgroundImage: 'linear-gradient(100deg, #f06ce0, #8b7bff)',
                                backgroundClip: 'text',
                                WebkitBackgroundClip: 'text',
                                color: 'transparent',
                            }}
                        >
                            Web3 natives
                        </div>
                    </div>
                </div>
            </div>

            {/* right: iPhone frame, half body, faded into the background */}
            <div
                style={{
                    position: 'absolute',
                    top: PHONE_TOP,
                    left: PHONE_LEFT,
                    width: PHONE_W,
                    height: PHONE_H,
                    display: 'flex',
                }}
            >
                {/* glow behind phone, mirrors PhonePreview.tsx */}
                <div
                    style={{
                        position: 'absolute',
                        inset: -60,
                        display: 'flex',
                        background:
                            'radial-gradient(circle, rgba(232,75,214,0.35) 0%, rgba(91,75,255,0.22) 55%, rgba(91,75,255,0) 72%)',
                    }}
                />
                <img src={iphoneFrameSrc} width={PHONE_W} height={PHONE_H} style={{ position: 'absolute', inset: 0 }} />
                {/* screenshot sits on top of the frame's screen cut-out, mirrors PhonePreview.tsx */}
                <img
                    src={screenshotSrc}
                    width={screen.width}
                    height={screen.height}
                    style={{
                        position: 'absolute',
                        top: screen.top,
                        left: screen.left,
                        objectFit: 'cover',
                        borderRadius: screen.radius,
                    }}
                />
            </div>

            {/* gradient covers the lower portion of the frame, blending the "half body"
                    phone into the background — the same technique the mobile hero uses */}
            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 280,
                    display: 'flex',
                    background:
                        'linear-gradient(180deg, rgba(8,5,15,0) 0%, rgba(8,5,15,0) 24%, rgba(8,5,15,0.78) 62%, #08050f 90%)',
                }}
            />
        </div>,
        {
            ...size,
            fonts: [{ name: 'Space Grotesk', data: bold, weight: 700, style: 'normal' }],
        },
    );
}
