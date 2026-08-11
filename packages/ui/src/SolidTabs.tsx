'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import type { ComponentType, ReactNode } from 'react';

export interface SolidTabsLinkProps {
    href: string;
    className?: string;
    children?: ReactNode;
}

export interface SolidTabsProps<T> {
    data: T[];
    link?: (value: T) => string;
    isSelected: (value: T) => boolean;
    itemRender: (value: T) => ReactNode;
    onChange?: (value: T) => void;
    LinkComponent: ComponentType<SolidTabsLinkProps>;
}

export function SolidTabs<T = unknown>({
    data,
    link,
    isSelected,
    itemRender,
    onChange,
    LinkComponent,
}: SolidTabsProps<T>) {
    return (
        <div>
            <ul className="no-scrollbar border-secondaryLine bg-thirdBottom relative inline-flex h-10 max-w-full items-center overflow-x-auto overflow-y-hidden rounded-md border px-[5px] py-1">
                {data.map((value, index) => {
                    const isActive = isSelected(value);
                    const className = classNames(
                        'hover:text-highlight inline-flex h-8 cursor-pointer items-center rounded px-3 text-sm font-medium transition-colors',
                        {
                            'text-second bg-transparent': !isActive,
                            'bg-lightBg text-highlight': isActive,
                        },
                    );

                    return (
                        <li
                            key={index}
                            className="shrink-0"
                            aria-current={isActive ? 'page' : undefined}
                            onClick={() => onChange?.(value)}
                        >
                            {link ? (
                                <LinkComponent className={className} href={link(value)}>
                                    {itemRender(value)}
                                </LinkComponent>
                            ) : (
                                <span className={className}>{itemRender(value)}</span>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
