import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { CardsAccountGuard } from '#/components/Cards/CardsAccountGuard.js';
import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';

/** Layout of the Cards account pages; the whole subtree is unreachable while the flag is off, and shows the Connect page until the account exists. */
export const Route = createFileRoute('/cards')({
    beforeLoad: () => {
        if (!isCardsEnabled()) throw redirect({ to: '/', replace: true });
    },
    component: CardsLayout,
});

function CardsLayout() {
    // No overflow clip here: the Portfolio page scrolls the window (its History list is a
    // window-scroll virtual list) and its nav and tab bars are sticky to it.
    return (
        <div className="flex w-full flex-1 flex-col">
            <CardsAccountGuard>
                <Outlet />
            </CardsAccountGuard>
        </div>
    );
}
