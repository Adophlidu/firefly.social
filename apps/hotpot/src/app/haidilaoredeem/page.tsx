import { StaffRedeemPage } from '#/components/StaffRedeemPage.js';

/** Staff redeem: scan customer QR (or optional ?code= from legacy redeem_url redirects). */
export default async function HaidilaoRedeemPage({
    searchParams,
}: {
    searchParams: Promise<{ code?: string | string[] }>;
}) {
    const params = await searchParams;
    const raw = params.code;
    const initialCode = typeof raw === 'string' ? raw : Array.isArray(raw) ? raw[0] : undefined;
    return <StaffRedeemPage initialCode={initialCode} />;
}
