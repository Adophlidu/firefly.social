import { StaffRedeemPage } from '#/components/StaffRedeemPage.js';

export default async function HaidilaoRedeemRoute({ params }: { params: Promise<{ code: string }> }) {
    const { code } = await params;
    return <StaffRedeemPage code={code} />;
}
