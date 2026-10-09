import { NavigationBar } from '#/components/NavigationBar.js';
import { AppDownloadButton } from '#/components/AppDownloadButton.js';
import { PhonePreview } from '#/components/HomePage/PhonePreview.js';
import { PlatformsMarquee } from '#/components/HomePage/PlatformsMarquee.js';
import { ANDROID_APK_URL, APPLE_TESTFLIGHT_URL } from '#/constants/index.js';

export function Section1() {
    return (
        <section className="landing-hero">
            <NavigationBar />
            <div className="landing-body" id="features">
                <div className="landing-copy">
                    <h1>
                        <span className="landing-title-keep">Everything app</span>
                        <br />
                        for <em>Web3 natives</em>
                    </h1>
                    <p>
                        Explore what&apos;s happening onchain.
                        <br />
                        Connect, collaborate, and grow influence.
                    </p>
                    <div className="landing-stores">
                        <AppDownloadButton store="apple" href="https://apps.apple.com/app/id1640183078" />
                        <AppDownloadButton
                            store="google"
                            href="https://play.google.com/store/apps/details?id=io.dimension.firefly"
                        />
                    </div>
                    <div className="landing-also">
                        Also on{' '}
                        <a href={APPLE_TESTFLIGHT_URL} target="_blank" rel="noreferrer">
                            TestFlight
                        </a>{' '}
                        &amp;{' '}
                        <a href={ANDROID_APK_URL} target="_blank" rel="noreferrer">
                            direct APK
                        </a>
                    </div>
                </div>
                <PhonePreview />
            </div>
            <PlatformsMarquee />
        </section>
    );
}
