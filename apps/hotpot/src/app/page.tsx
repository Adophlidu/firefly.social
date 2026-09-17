import { Hero } from '#/components/Hero.js';
import { Quests } from '#/components/Quests.js';
import { Roadmap } from '#/components/Roadmap.js';
import { VoucherRedeemDialog } from '#/components/VoucherRedeemDialog.js';
import { WinnersList } from '#/components/WinnersList.js';
import { HotpotDataProvider } from '#/contexts/HotpotDataContext.js';

export default function Home() {
    return (
        <HotpotDataProvider>
            {/* Main Header & Nav */}
            <header className="mx-auto max-w-7xl px-4 pt-6 pb-4 sm:px-6" data-purpose="main-header" />

            <main className="mx-auto max-w-7xl space-y-6 px-[30px] py-6 sm:space-y-20 sm:px-6 sm:py-10">
                <Hero />
                <Roadmap />
                <Quests />
                <WinnersList />
            </main>

            {/* Site Footer */}
            <footer className="mx-auto max-w-7xl space-y-8 px-4 pt-12 pb-16 sm:px-6" data-purpose="site-footer" />

            <VoucherRedeemDialog />
        </HotpotDataProvider>
    );
}
