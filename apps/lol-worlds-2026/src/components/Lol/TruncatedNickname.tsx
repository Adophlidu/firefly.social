'use client';

import * as Popover from '@radix-ui/react-popover';
import { useLayoutEffect, useRef, useState } from 'react';

interface TruncatedNicknameProps {
    nickname: string;
    className?: string;
}

export function TruncatedNickname({ nickname, className = '' }: TruncatedNicknameProps) {
    const textRef = useRef<HTMLSpanElement>(null);
    const [isTruncated, setIsTruncated] = useState(false);

    useLayoutEffect(() => {
        const el = textRef.current;
        if (!el) return;

        const checkTruncation = () => {
            setIsTruncated(el.scrollWidth > el.clientWidth);
        };

        checkTruncation();

        const observer = new ResizeObserver(checkTruncation);
        observer.observe(el);
        return () => observer.disconnect();
    }, [nickname, isTruncated]);

    const label = (
        <span ref={textRef} className="block truncate">
            {nickname}
        </span>
    );

    if (!isTruncated) {
        return <div className={className}>{label}</div>;
    }

    return (
        <Popover.Root>
            <Popover.Trigger asChild>
                <button type="button" className={`${className} cursor-pointer`} aria-label={nickname}>
                    {label}
                </button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    side="top"
                    align="center"
                    sideOffset={6}
                    collisionPadding={16}
                    className="z-50 max-w-[min(260px,calc(100vw-32px))] rounded-lg border border-[#303447] bg-[#171b2c] px-3 py-2 text-sm leading-5 font-medium break-all text-white shadow-[0_8px_24px_rgba(0,0,0,0.4)] focus:outline-none"
                >
                    {nickname}
                    <Popover.Arrow className="fill-[#171b2c]" width={12} height={6} />
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
