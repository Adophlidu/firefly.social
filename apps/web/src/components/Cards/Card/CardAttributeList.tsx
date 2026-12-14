'use client';

import type { RenaissCollectible, RenaissCollectibleAttribute } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

type CardAttributeSource = Pick<
    RenaissCollectible,
    'type' | 'pokemonName' | 'gradingCompany' | 'grade' | 'setName' | 'year' | 'cardNumber' | 'attributes'
>;

export interface CardAttributeRow {
    key: string;
    label: string;
    value: string;
}

/** Upper case as in the design: `POKEMON` stays, `one_piece` → `ONE PIECE`. */
export function formatCardType(type: string | null | undefined) {
    if (!type) return '';
    return type
        .split(/[_\s-]+/)
        .filter(Boolean)
        .map((word) => word.toUpperCase())
        .join(' ');
}

/** The trait name under whichever key the collectible read carries it; `''` when it has none. */
function getAttributeTrait(attribute: RenaissCollectibleAttribute) {
    return attribute.trait ?? attribute.trait_type ?? attribute.key ?? '';
}

function normalizeTrait(trait: string) {
    return trait.trim().toLowerCase();
}

function toValue(value: string | number | null | undefined) {
    if (value === null || value === undefined) return '';
    return String(value).trim();
}

interface CardAttributeListProps {
    collectible: CardAttributeSource;
    className?: string;
}

export const CardAttributeList = memo(function CardAttributeList({ collectible, className }: CardAttributeListProps) {
    const { t } = useLingui();

    const rows = useMemo(() => {
        const attributes = collectible.attributes ?? [];
        const findTrait = (...traits: string[]) => {
            for (const trait of traits) {
                const value = toValue(
                    attributes.find(
                        (attribute) => normalizeTrait(getAttributeTrait(attribute)) === normalizeTrait(trait),
                    )?.value,
                );
                if (value) return value;
            }
            return '';
        };

        // The design order; a top-level field wins over its trait, and the traits consumed here are not
        // repeated in the dynamic tail. The card read sends only `attributes` (`Character`, `Grader`,
        // `Cert Number`, ...), the v1 reads send the top-level fields as well.
        const known: Array<CardAttributeRow & { traits?: string[] }> = [
            { key: 'type', label: t`Type`, value: formatCardType(collectible.type) },
            { key: 'language', label: t`Language`, value: findTrait('Language'), traits: ['Language'] },
            {
                key: 'character',
                label: t`Character Name`,
                value: toValue(collectible.pokemonName) || findTrait('Character', 'Character Name'),
                traits: ['Character', 'Character Name'],
            },
            {
                key: 'grader',
                label: t`Grader`,
                value: toValue(collectible.gradingCompany) || findTrait('Grader'),
                traits: ['Grader'],
            },
            {
                key: 'grade',
                label: t`Grade`,
                value: toValue(collectible.grade) || findTrait('Grade'),
                traits: ['Grade'],
            },
            { key: 'set', label: t`Set`, value: toValue(collectible.setName) || findTrait('Set'), traits: ['Set'] },
            { key: 'year', label: t`Year`, value: toValue(collectible.year) || findTrait('Year'), traits: ['Year'] },
            { key: 'variation', label: t`Variation`, value: findTrait('Variation'), traits: ['Variation'] },
            {
                key: 'serial',
                label: t`Serial`,
                value: findTrait('Serial', 'Cert Number'),
                traits: ['Serial', 'Cert Number'],
            },
            {
                key: 'card-number',
                label: t`Card Number`,
                value: toValue(collectible.cardNumber) || findTrait('Card Number'),
                traits: ['Card Number'],
            },
        ];
        const consumed = new Set(known.flatMap((row) => (row.traits ?? []).map(normalizeTrait)));

        const extra: CardAttributeRow[] = attributes
            .map((attribute, index) => ({ attribute, index, trait: getAttributeTrait(attribute) }))
            .filter(({ trait }) => trait && !consumed.has(normalizeTrait(trait)))
            .map(({ attribute, index, trait }) => ({
                key: `attribute-${index}-${trait}`,
                label: trait,
                value: toValue(attribute.value),
            }));

        return [...known, ...extra]
            .filter((row) => row.label && row.value)
            .map(({ key, label, value }) => ({ key, label, value }));
    }, [collectible, t]);

    if (!rows.length) return null;

    return (
        <section className={cn('flex w-full flex-col gap-2 border-b border-line pb-3', className)}>
            <h2 className="py-3 text-sm font-medium leading-5 text-main">
                <Trans>Card Details</Trans>
            </h2>
            <dl className="flex flex-col gap-2">
                {rows.map((row) => (
                    <div key={row.key} className="flex items-start justify-between gap-3 text-sm font-medium leading-5">
                        <dt className="shrink-0 text-third">{row.label}</dt>
                        <dd className="min-w-0 break-words text-right text-main">{row.value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
});
