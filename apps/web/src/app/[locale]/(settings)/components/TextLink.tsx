'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { cn } from '@dimensiondev/utils/cn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import type { ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { usePathname } from '#/esm/navigation.js';

interface TextLinkProps {
    name: ReactNode;
    link: `/${string}`;
    relatedLinks?: Array<`/${string}`>;
}

export function TextLink({ name, link, relatedLinks }: TextLinkProps) {
    const pathname = usePathname();

    const matched =
        isRoutePathname(pathname, link) ||
        !!relatedLinks?.some((relatedLink) => isRoutePathname(pathname, relatedLink));

    return (
        <Link
            className={cn(
                'mb-6 flex items-center justify-between border-b border-line px-6 pb-1 text-[18px] leading-6 text-main hover:font-bold lg:px-0',
                matched ? 'font-bold' : 'font-normal',
            )}
            key={link}
            href={link}
        >
            {name}
            <ChevronRightIcon width={20} height={20} />
        </Link>
    );
}
