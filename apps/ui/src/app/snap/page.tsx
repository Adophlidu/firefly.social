import { redirect } from 'next/navigation.js';

/**
 * The standalone "Snap" category was folded into "Post Links" (Snap is the third
 * Farcaster post-link embed protocol, alongside Frame V1 / V2). Send the bare
 * legacy category URL to the first Snap entry so old links keep landing on real
 * content.
 */
export default function LegacySnapPage() {
    redirect('/post-links/snap-card');
}
