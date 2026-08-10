'use client';

import { AddressLink } from '@dimensiondev/ui/AddressLink';

import { DemoAnchor } from '#/components/catalog/DemoAnchor.js';

export function AddressLinkDemo() {
    return (
        <AddressLink
            addressLink="https://etherscan.io/address/0x1234567890abcdef1234567890abcdef12345678"
            tooltipContent="View on explorer"
            LinkComponent={DemoAnchor}
        />
    );
}
