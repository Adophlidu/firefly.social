import styles from '#/components/FireflyHotpot/FireflyHotpot.module.css';
import { Hero } from '#/components/FireflyHotpot/Hero.js';
import { Quests } from '#/components/FireflyHotpot/Quests.js';
import { Roadmap } from '#/components/FireflyHotpot/Roadmap.js';
import { VoucherWallet } from '#/components/FireflyHotpot/VoucherWallet.js';
import { WinnersList } from '#/components/FireflyHotpot/WinnersList.js';
import { hotpotBungee, hotpotChango, hotpotFredoka, hotpotNotoSansSC, hotpotSpaceMono } from '#/fonts/hotpot.js';

// Standalone promo page embedded elsewhere via <iframe src="https://firefly.social/firefly-hotpot-iframe">.
// Ported from a static prototype; keeps its own font/color system (namespaced `hotpot*`
// Tailwind tokens) instead of the host app's design system, so it never bleeds into or
// is affected by the rest of firefly.social.
export function FireflyHotpotPage() {
    return (
        <div
            className={`text-hotpot-border selection:bg-hotpot-yellow selection:text-hotpot-deepred ${hotpotBungee.variable} ${hotpotChango.variable} ${hotpotFredoka.variable} ${hotpotNotoSansSC.variable} ${hotpotSpaceMono.variable} font-hotpotHans ${styles.page}`}
        >
            <header className="mx-auto max-w-7xl px-4 pb-4 pt-6 min-[640px]:px-6" />

            <main className="mx-auto max-w-7xl space-y-12 px-4 py-6 min-[640px]:px-6 min-[640px]:py-10">
                <Hero />
                <Roadmap />
                <Quests />
                <WinnersList />
                <VoucherWallet />
            </main>

            <footer className="mx-auto max-w-7xl space-y-8 px-4 pb-16 pt-12 min-[640px]:px-6" />
        </div>
    );
}
