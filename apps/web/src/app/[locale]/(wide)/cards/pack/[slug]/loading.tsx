import { CardPackDetailSkeleton } from '#/components/Cards/Pack/CardPackDetailSkeleton.js';
import { CardsPageHeader } from '#/components/Cards/shared/CardsPageHeader.js';

export default function LoadingPage() {
    return (
        <>
            <CardsPageHeader showBack />
            <CardPackDetailSkeleton />
        </>
    );
}
