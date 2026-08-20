export function ThinkingIndicator() {
    return (
        <div className="flex items-center gap-3 py-2">
            <div className="breath-dot size-3 rounded-full bg-main" />
            <style jsx>{`
                @keyframes breath {
                    0% {
                        transform: scale(1);
                        opacity: 0.6;
                    }
                    50% {
                        transform: scale(1.4);
                        opacity: 1;
                    }
                    100% {
                        transform: scale(1);
                        opacity: 0.6;
                    }
                }
                .breath-dot {
                    animation: breath 1.4s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
