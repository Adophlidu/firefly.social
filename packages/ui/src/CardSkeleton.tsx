export interface CardSkeletonProps {
    height: number;
}

export function CardSkeleton({ height }: CardSkeletonProps) {
    return (
        <div
            className="flex w-full shrink-0 animate-pulse flex-col gap-4 motion-reduce:animate-none"
            style={{ height }}
        >
            <div className="bg-skeleton mx-3 h-7" />
            <div className="bg-skeleton w-full flex-1 rounded-xl" />
        </div>
    );
}
