export interface CardSkeletonProps {
    height: number;
}

export function CardSkeleton({ height }: CardSkeletonProps) {
    return (
        <div className="flex w-full shrink-0 animate-pulse flex-col gap-4" style={{ height }}>
            <div className="bg-bg mx-3 h-7" />
            <div className="bg-bg w-full flex-1 rounded-xl" />
        </div>
    );
}
