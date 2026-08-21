'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import {
    ArrowsRightLeftIcon,
    ArrowTrendingUpIcon,
    BanknotesIcon,
    BuildingStorefrontIcon,
    ChartBarIcon,
    ChatBubbleBottomCenterTextIcon,
    ChatBubbleLeftRightIcon,
    ChevronDownIcon,
    CircleStackIcon,
    ClipboardDocumentListIcon,
    ClockIcon,
    CodeBracketSquareIcon,
    CommandLineIcon,
    CubeTransparentIcon,
    CurrencyDollarIcon,
    DocumentCheckIcon,
    DocumentMagnifyingGlassIcon,
    DocumentTextIcon,
    EyeIcon,
    FolderIcon,
    GlobeAltIcon,
    IdentificationIcon,
    LifebuoyIcon,
    LinkIcon,
    LockClosedIcon,
    MagnifyingGlassIcon,
    PaperAirplaneIcon,
    PencilSquareIcon,
    PhotoIcon,
    PuzzlePieceIcon,
    QuestionMarkCircleIcon,
    ScaleIcon,
    SparklesIcon,
    Square3Stack3DIcon,
    TagIcon,
    UserIcon,
    WalletIcon,
} from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import type { EveDynamicToolPart } from 'eve/client';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

import { QuestionOptionList } from '#/components/QuestionOptionList.js';
import css from '#/components/ToolCallCard.module.css';
import { useSandboxPreviewExpired } from '#/hooks/useSandboxPreviewExpired.js';
import { requestHostOpenMediaViewer } from '#/lib/iframeBridge.js';
import { isQuestionInputPart, resolveInputAnswer, resolveInputPrompt } from '#/lib/resolveInputAnswer.js';
import { extractSandboxPreview } from '#/lib/sandboxPreview.js';
import { fetchSandboxPreviewLiveness } from '#/lib/sandboxPreviewLiveness.js';
import { toolRowDetail, type ToolRowIcon, toolRowModel } from '#/lib/toolRowModel.js';
import { describeWalletApprovalFromPart, type WalletApprovalView } from '#/lib/walletApproval.js';

interface ToolCallCardProps {
    part: EveDynamicToolPart;
    /** True when this part sits on the latest message. */
    interactive: boolean;
    /**
     * True only while the owning message is actively streaming a live turn.
     * Gates the sandbox-preview auto-open (see below) so reloading a page and
     * replaying history never pops the Media Viewer open on its own — only a
     * turn happening right now does.
     */
    isStreaming: boolean;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
}

/**
 * Official Etherscan circle mark (`etherscan-logo-circle-light.svg`),
 * recolored to currentColor so it follows the tool-row text color.
 */
function EtherscanIcon({ width = 14, height = 14 }: { width?: number; height?: number }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} fill="none" viewBox="-12 -12 146 146">
            <path
                fill="currentColor"
                d="M25.29 57.9139C25.2901 57.2347 25.4244 56.5623 25.6851 55.9352C25.9458 55.308 26.3278 54.7386 26.8092 54.2595C27.2907 53.7804 27.8619 53.4011 28.4903 53.1434C29.1187 52.8858 29.7918 52.7548 30.471 52.7579L39.061 52.7859C40.4305 52.7859 41.744 53.33 42.7124 54.2984C43.6809 55.2669 44.225 56.5803 44.225 57.9499V90.4299C45.192 90.1429 46.434 89.8369 47.793 89.5169C48.737 89.2952 49.5783 88.761 50.1805 88.0009C50.7826 87.2409 51.1102 86.2996 51.11 85.3299V45.0399C51.11 43.6702 51.654 42.3567 52.6224 41.3881C53.5908 40.4195 54.9043 39.8752 56.274 39.8749H64.881C66.2506 39.8752 67.5641 40.4195 68.5325 41.3881C69.5009 42.3567 70.045 43.6702 70.045 45.0399V82.4329C70.045 82.4329 72.2 81.5609 74.299 80.6749C75.0787 80.3452 75.7441 79.7931 76.2122 79.0877C76.6803 78.3822 76.9302 77.5545 76.931 76.7079V32.1299C76.931 30.7605 77.4749 29.4472 78.4431 28.4788C79.4113 27.5103 80.7245 26.9662 82.0939 26.9659H90.701C92.0706 26.9659 93.384 27.51 94.3525 28.4784C95.3209 29.4468 95.865 30.7603 95.865 32.1299V68.8389C103.327 63.4309 110.889 56.9269 116.89 49.1059C117.761 47.9707 118.337 46.6377 118.567 45.2257C118.797 43.8138 118.674 42.3668 118.209 41.0139C115.431 33.0217 111.016 25.6973 105.245 19.5096C99.474 13.3218 92.4749 8.40687 84.6955 5.07934C76.9161 1.75182 68.5277 0.0849617 60.0671 0.185439C51.6065 0.285917 43.2601 2.15152 35.562 5.66286C27.8638 9.17419 20.9834 14.2539 15.3611 20.577C9.73881 26.9001 5.49842 34.3272 2.91131 42.3832C0.324207 50.4391 -0.552649 58.9464 0.336851 67.3607C1.22635 75.775 3.86263 83.911 8.07696 91.2479C8.81111 92.5135 9.89118 93.5434 11.1903 94.2165C12.4894 94.8896 13.9536 95.178 15.411 95.0479C17.039 94.9049 19.066 94.7019 21.476 94.4189C22.5251 94.2998 23.4937 93.7989 24.1972 93.0116C24.9008 92.2244 25.2901 91.2058 25.291 90.1499L25.29 57.9139Z"
            />
            <path
                fill="currentColor"
                fillOpacity="0.55"
                d="M25.1021 110.009C34.1744 116.609 44.8959 120.571 56.0802 121.456C67.2646 122.34 78.4757 120.114 88.4731 115.022C98.4705 109.93 106.864 102.172 112.726 92.6059C118.587 83.0395 121.688 72.0381 121.685 60.8188C121.685 59.4188 121.62 58.0337 121.527 56.6567C99.308 89.7947 58.2831 105.287 25.104 110.004"
            />
        </svg>
    );
}

/**
 * OKX X mark — the rightmost glyph from Wikimedia Commons `OKX_Logo.svg`.
 */
function OkxIcon({ width = 14, height = 14 }: { width?: number; height?: number }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="-40 -40 304 304"
            fill="currentColor"
        >
            <g transform="translate(-689.401 -428.006)">
                <path d="M833.783 502.673H769.074C766.325 502.673 764.096 504.901 764.096 507.65V572.36C764.096 575.109 766.325 577.338 769.074 577.338H833.783C836.532 577.338 838.761 575.109 838.761 572.36V507.65C838.761 504.901 836.532 502.673 833.783 502.673Z" />
                <path d="M759.088 428.006H694.379C691.63 428.006 689.401 430.234 689.401 432.984V497.693C689.401 500.442 691.63 502.671 694.379 502.671H759.088C761.838 502.671 764.066 500.442 764.066 497.693V432.984C764.066 430.234 761.838 428.006 759.088 428.006Z" />
                <path d="M908.418 428.006H843.708C840.959 428.006 838.73 430.234 838.73 432.984V497.693C838.73 500.442 840.959 502.671 843.708 502.671H908.418C911.167 502.671 913.395 500.442 913.395 497.693V432.984C913.395 430.234 911.167 428.006 908.418 428.006Z" />
                <path d="M759.088 577.334H694.379C691.63 577.334 689.401 579.562 689.401 582.311V647.021C689.401 649.77 691.63 651.999 694.379 651.999H759.088C761.838 651.999 764.066 649.77 764.066 647.021V582.311C764.066 579.562 761.838 577.334 759.088 577.334Z" />
                <path d="M908.418 577.334H843.708C840.959 577.334 838.73 579.562 838.73 582.311V647.021C838.73 649.77 840.959 651.999 843.708 651.999H908.418C911.167 651.999 913.395 649.77 913.395 647.021V582.311C913.395 579.562 911.167 577.334 908.418 577.334Z" />
            </g>
        </svg>
    );
}

/** Same glyph as `@dimensiondev/assets/farcaster-fill.svg`. */
function FarcasterIcon({ width = 14, height = 14 }: { width?: number; height?: number }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} fill="none" viewBox="0 0 16 16">
            <path
                fill="currentColor"
                fillRule="evenodd"
                clipRule="evenodd"
                d="M11.9856 3.45836V4.24973H12.9913H13.997L13.7947 5.0411L13.5924 5.83247H13.3953H13.1983V8.9534V12.0744L13.3195 12.0981C13.398 12.1135 13.4692 12.1675 13.5215 12.2514C13.5766 12.3398 13.6023 12.451 13.6023 12.6012C13.6025 12.8145 13.607 12.8235 13.7462 12.8885C13.8407 12.9326 13.9106 13.004 13.9503 13.0971C13.9853 13.179 14.0056 13.3245 13.9986 13.4429L13.9865 13.6472H11.9856H9.98462V13.3635C9.98462 13.1203 9.99812 13.0656 10.0794 12.981C10.1315 12.9268 10.2159 12.8721 10.2668 12.8596C10.3505 12.839 10.361 12.8094 10.3757 12.5547C10.3901 12.3056 10.4051 12.2615 10.5038 12.1784C10.5654 12.1266 10.651 12.0843 10.6943 12.0843C10.7709 12.0843 10.7729 12.0416 10.7722 10.3532C10.7716 8.99001 10.7589 8.56316 10.7124 8.34506C10.6799 8.19272 10.5684 7.89892 10.4645 7.69218C10.3105 7.3856 10.2153 7.25716 9.94822 6.99578C9.68122 6.73439 9.55002 6.64117 9.23682 6.49041C9.02552 6.38872 8.72542 6.27955 8.56982 6.24774C8.41412 6.21596 8.16332 6.18965 8.01222 6.18925C7.86123 6.1889 7.59747 6.21581 7.42611 6.24904C7.24158 6.28485 6.96617 6.38096 6.75071 6.48479C6.53445 6.58897 6.2852 6.74962 6.13615 6.88087C5.99823 7.00231 5.79526 7.23358 5.68511 7.39482C5.57495 7.55602 5.44515 7.79126 5.39669 7.91756C5.34822 8.04386 5.28285 8.27787 5.25148 8.43757C5.20791 8.65931 5.19441 9.12441 5.19441 10.4061C5.19441 12.0786 5.19469 12.0843 5.27837 12.0843C5.32453 12.0843 5.41548 12.1363 5.48048 12.1999C5.58704 12.3043 5.59864 12.341 5.59864 12.5751C5.59864 12.8189 5.60475 12.8361 5.69982 12.8594C5.75549 12.8731 5.84644 12.9371 5.90194 13.0017C5.98829 13.1022 6.00288 13.1587 6.00288 13.3931V13.667H4.00191H2.00093V13.3685C2.00093 13.1056 2.01261 13.0585 2.09851 12.9744C2.1522 12.9218 2.24315 12.8673 2.30063 12.8532C2.39955 12.8289 2.40517 12.8138 2.40517 12.572C2.40517 12.4314 2.42481 12.2805 2.44883 12.2366C2.47288 12.1926 2.55474 12.1313 2.63073 12.1002L2.76898 12.0436V9.00061C2.76898 7.327 2.78002 5.92949 2.79352 5.89506C2.81401 5.84275 2.78228 5.83247 2.60045 5.83247H2.38285L2.19096 5.07078C2.08542 4.65183 1.99948 4.29571 2 4.27941C2.00053 4.26311 2.4466 4.24973 2.99131 4.24973H3.9817V3.45836V2.66699H7.98363H11.9856V3.45836Z"
            />
        </svg>
    );
}

/** Same glyph as `@dimensiondev/assets/lens-fill.svg`. */
function LensIcon({ width = 14, height = 14 }: { width?: number; height?: number }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} fill="none" viewBox="0 0 16 16">
            <path
                fill="currentColor"
                d="M14.5765 13.11L14.433 13.1765C13.572 13.572 12.585 13.677 11.6575 13.467C11.157 13.355 10.6915 13.159 10.268 12.8895C11.108 13.11 12.025 13.005 12.7985 12.5955C12.8335 12.578 12.872 12.557 12.907 12.536L13.0575 12.452L12.6375 11.7135L12.487 11.801C12.459 11.8185 12.431 11.8325 12.403 11.8465C11.5665 12.2875 10.5795 12.256 9.764 11.766C9.0395 11.332 8.5705 10.6145 8.455 9.799C9.4525 9.708 11.899 9.281 13.8625 7.3175C13.915 7.265 13.9675 7.2125 14.0165 7.16C14.559 6.586 14.818 5.9035 14.762 5.1825C14.713 4.549 14.4225 3.9365 13.9465 3.4605C13.4705 2.9845 12.8545 2.6905 12.2245 2.645C11.661 2.5995 11.108 2.7535 10.6215 3.086C10.513 2.505 10.233 2.0115 9.8025 1.6405C9.3195 1.2275 8.6825 1 8.007 1C7.3315 1 6.691 1.2275 6.2115 1.6405C5.781 2.0115 5.501 2.505 5.3925 3.086C4.906 2.7535 4.3565 2.5995 3.7895 2.645C3.156 2.694 2.5435 2.9845 2.0675 3.4605C1.588 3.94 1.2975 4.5525 1.252 5.1825C1.196 5.9035 1.455 6.586 1.9975 7.16C2.0465 7.2125 2.099 7.265 2.1515 7.3175C4.115 9.281 6.558 9.708 7.559 9.799C7.4435 10.6145 6.971 11.332 6.25 11.766C5.431 12.2595 4.444 12.2875 3.611 11.8465C3.583 11.8325 3.555 11.815 3.527 11.801L3.3765 11.7135L2.9565 12.452L3.107 12.536C3.142 12.557 3.1805 12.578 3.2155 12.5955C3.9925 13.005 4.9095 13.11 5.746 12.8895C5.326 13.159 4.857 13.355 4.3565 13.467C3.429 13.677 2.442 13.572 1.581 13.1765L1.4375 13.11L1 13.845L1.1715 13.9255C2.2005 14.4085 3.4115 14.5415 4.5315 14.293C5.6935 14.0305 6.7015 13.4005 7.447 12.4695C7.4925 12.4135 7.5345 12.354 7.58 12.298V14.4225H8.427V12.291C8.4725 12.3505 8.5145 12.4135 8.5635 12.4695C9.309 13.4005 10.317 14.0305 11.479 14.293C11.8535 14.377 12.2385 14.419 12.6235 14.419C13.39 14.419 14.153 14.2475 14.839 13.9255L15 13.845L14.5765 13.11ZM6.18 3.9295C6.18 3.8805 6.1765 3.8315 6.1765 3.779C6.1765 3.7125 6.1765 3.646 6.18 3.583C6.2115 2.386 7.146 1.84 8 1.84C8.854 1.84 9.7885 2.386 9.82 3.583C9.8235 3.6495 9.8235 3.716 9.8235 3.779C9.8235 3.8315 9.8235 3.8805 9.82 3.933L9.7885 5.074L10.583 4.234C10.6145 4.199 10.646 4.1675 10.681 4.1325C10.7265 4.087 10.7755 4.0415 10.821 3.996C11.689 3.1735 12.7355 3.4465 13.341 4.052C13.9465 4.6575 14.2195 5.7005 13.397 6.572C13.3515 6.621 13.306 6.6665 13.2605 6.712C11.045 8.9345 8.028 8.973 8 8.973C7.9685 8.973 4.9585 8.9345 2.7395 6.7155C2.694 6.67 2.6485 6.621 2.603 6.5755C1.7805 5.704 2.0535 4.661 2.659 4.0555C3.023 3.6915 3.5025 3.4815 3.9715 3.4815C4.409 3.4815 4.815 3.6565 5.179 3.9995C5.228 4.045 5.2735 4.0905 5.319 4.136C5.354 4.1745 5.389 4.2095 5.4275 4.248L6.215 5.0775L6.18 3.9295Z"
            />
        </svg>
    );
}

/** Same glyph as `@dimensiondev/assets/x-fill.svg`. */
function XLogoIcon({ width = 14, height = 14 }: { width?: number; height?: number }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} fill="none" viewBox="0 0 16 16">
            <path
                fill="currentColor"
                d="M9.26815 6.94756L14.2318 1.17773H13.0556L8.74564 6.18759L5.30332 1.17773H1.33301L6.53847 8.75352L1.33301 14.8041H2.5093L7.06069 9.51349L10.696 14.8041H14.6663L9.26786 6.94756H9.26815ZM7.65706 8.82027L7.12964 8.06589L2.93313 2.06323H4.73984L8.12647 6.90757L8.6539 7.66195L13.0561 13.9588H11.2494L7.65706 8.82056V8.82027Z"
            />
        </svg>
    );
}

const TOOL_ICONS: Record<ToolRowIcon, ReactNode> = {
    market: <ArrowTrendingUpIcon width={14} height={14} />,
    chain: <CircleStackIcon width={14} height={14} />,
    trade: <ArrowsRightLeftIcon width={14} height={14} />,
    social: <UserIcon width={14} height={14} />,
    wallet: <BanknotesIcon width={14} height={14} />,
    search: <MagnifyingGlassIcon width={14} height={14} />,
    read: <GlobeAltIcon width={14} height={14} />,
    others: <SparklesIcon width={14} height={14} />,
    etherscan: <EtherscanIcon width={14} height={14} />,
    okx: <OkxIcon width={14} height={14} />,
    cli: <CommandLineIcon width={14} height={14} />,
    farcaster: <FarcasterIcon width={14} height={14} />,
    lens: <LensIcon width={14} height={14} />,
    x: <XLogoIcon width={14} height={14} />,
    sandbox: <CubeTransparentIcon width={14} height={14} />,
    readFile: <DocumentTextIcon width={14} height={14} />,
    writeFile: <PencilSquareIcon width={14} height={14} />,
    todo: <ClipboardDocumentListIcon width={14} height={14} />,
    quotes: <CurrencyDollarIcon width={14} height={14} />,
    metadata: <TagIcon width={14} height={14} />,
    exchange: <BuildingStorefrontIcon width={14} height={14} />,
    sentiment: <ScaleIcon width={14} height={14} />,
    markets: <ChartBarIcon width={14} height={14} />,
    allowance: <LockClosedIcon width={14} height={14} />,
    rescue: <LifebuoyIcon width={14} height={14} />,
    liquidity: <Square3Stack3DIcon width={14} height={14} />,
    identity: <IdentificationIcon width={14} height={14} />,
    connection: <LinkIcon width={14} height={14} />,
    walletList: <WalletIcon width={14} height={14} />,
    walletTx: <ClockIcon width={14} height={14} />,
    signMessage: <ChatBubbleBottomCenterTextIcon width={14} height={14} />,
    signTypedData: <CodeBracketSquareIcon width={14} height={14} />,
    signTx: <DocumentCheckIcon width={14} height={14} />,
    sendTx: <PaperAirplaneIcon width={14} height={14} />,
    grep: <DocumentMagnifyingGlassIcon width={14} height={14} />,
    glob: <FolderIcon width={14} height={14} />,
    image: <PhotoIcon width={14} height={14} />,
    skill: <PuzzlePieceIcon width={14} height={14} />,
};

/**
 * Signature / typed-data / transaction details for a wallet HITL card.
 * Rendered above the Approve / Deny buttons so the payload can be read
 * before the call is authorized.
 */
const WalletApprovalBody = memo(function WalletApprovalBody({ view }: { view: WalletApprovalView }) {
    return (
        <div className="ml-[21px] flex flex-col gap-2">
            {view.warnings.map((warning) => (
                <p key={warning} className="whitespace-pre-wrap text-sm leading-5 text-warn">
                    {warning}
                </p>
            ))}
            <p className="whitespace-pre-wrap text-sm leading-5 text-main">{view.headline}</p>
            {view.rows.length > 0 ? (
                <dl className="flex flex-col gap-1 text-sm leading-5">
                    {view.rows.map((row) => (
                        <div key={row.label} className="flex gap-2">
                            <dt className="shrink-0 text-second">{row.label}</dt>
                            <dd className="min-w-0 break-all text-main">{row.value}</dd>
                        </div>
                    ))}
                </dl>
            ) : null}
            {view.payload ? (
                <p className="max-h-36 overflow-y-auto whitespace-pre-wrap break-all text-xs text-second">
                    {view.payload}
                </p>
            ) : null}
        </div>
    );
});

/**
 * One tool-call summary row, adapted from eve's own reference chat UI
 * (deepseek-harness's packages/client/ui-tool/src/client/tool/components/ToolRow.tsx):
 * a single collapsed line — variant icon, tool name, a separator dot, a
 * one-line detail. The detail tracks live status: input args while the call
 * is in flight, the return value once it arrives, or the error message (in
 * the error color) if it fails. Expanding hides that detail and moves the
 * compact output below so the same text is never shown twice. A running call
 * keeps its icon and pulses the whole summary row left-to-right instead of a spinner.
 *
 * When the turn is parked on `approval-requested` (firefly_agent's HITL
 * pause, doc/api.md §6), this renders an approval card instead. Question
 * cards (`ask_question` / `kind: 'question'`) show `inputRequest.prompt`
 * as the question body. Wallet-approval cards read `inputRequest.action`
 * (falling back to the tool part when eve's projection dropped it) and
 * render the signature / typed data / transaction payload. Other
 * tool-approval cards skip the generic "Approve tool call: X" string and
 * only show the option buttons. Question cards render a radio list instead
 * of chips; arrow keys move the highlight even while the composer is
 * focused. Once the user has replied, or the card is
 * no longer on the latest message, the selected answer is shown and the
 * reply controls are not.
 */
export const ToolCallCard = memo(function ToolCallCard({
    part,
    interactive,
    isStreaming,
    onRespond,
}: ToolCallCardProps) {
    const { t } = useLingui();
    const [expanded, setExpanded] = useState(false);
    const [freeformText, setFreeformText] = useState('');
    const [clickedExpired, setClickedExpired] = useState(false);
    const [isOpeningPreview, setIsOpeningPreview] = useState(false);

    // Hooks run unconditionally, ahead of the isInputCard early return below
    // (Rules of Hooks) — a HITL card can settle into a plain output card
    // across renders of this same instance, so the branch isn't stable.
    const preview = part.state === 'output-available' ? extractSandboxPreview(part.toolName, part.output) : null;
    const previewUrl = preview?.url ?? null;
    const probedExpired = useSandboxPreviewExpired(preview, Boolean(preview) && !isStreaming);
    const previewExpired = clickedExpired || probedExpired;
    const previewTitle = toolRowModel(part.toolName, part.input, undefined, undefined).title;
    const autoOpenedUrlRef = useRef<string | null>(null);
    useEffect(() => {
        if (!isStreaming || !previewUrl || previewExpired || autoOpenedUrlRef.current === previewUrl) return;
        autoOpenedUrlRef.current = previewUrl;
        requestHostOpenMediaViewer(previewUrl, previewTitle);
    }, [isStreaming, previewUrl, previewExpired, previewTitle]);

    const inputAnswer = resolveInputAnswer(part);
    const isQuestion = isQuestionInputPart(part);
    const isInputCard =
        part.state === 'approval-requested' ||
        (isQuestion &&
            (part.state === 'approval-responded' || part.state === 'output-available' || Boolean(inputAnswer)));

    if (isInputCard) {
        const inputRequest = part.toolMetadata?.eve?.inputRequest;
        const model = toolRowModel(part.toolName, part.input, undefined, undefined);
        const pending = part.state === 'approval-requested' && interactive && !inputAnswer;
        const questionPrompt = isQuestion ? resolveInputPrompt(part) : undefined;
        const walletApproval = isQuestion ? null : describeWalletApprovalFromPart(part);
        const options = inputRequest?.options ?? [];

        return (
            <div className="flex flex-col gap-2">
                <div className="flex h-6 items-center gap-1.5">
                    <span className="flex size-3.5 shrink-0 items-center justify-center text-second" aria-hidden>
                        {isQuestion ? (
                            pending ? (
                                <QuestionMarkCircleIcon width={14} height={14} />
                            ) : (
                                <ChatBubbleLeftRightIcon width={14} height={14} />
                            )
                        ) : (
                            TOOL_ICONS[model.icon]
                        )}
                    </span>
                    <span className="text-xs text-second">{model.title}</span>
                    {pending ? <span className="text-xs text-second">· {t`Needs your approval`}</span> : null}
                </div>
                {questionPrompt ? (
                    <p className="ml-[21px] whitespace-pre-wrap text-sm leading-5 text-main">{questionPrompt}</p>
                ) : null}
                {walletApproval ? <WalletApprovalBody view={walletApproval} /> : null}
                {pending ? (
                    <>
                        {isQuestion && inputRequest && options.length > 0 ? (
                            <QuestionOptionList
                                requestId={inputRequest.requestId}
                                options={options}
                                onSelect={(optionId) => onRespond({ requestId: inputRequest.requestId, optionId })}
                            />
                        ) : options.length > 0 ? (
                            <div className="ml-[21px] flex flex-wrap gap-2">
                                {options.map((option) => (
                                    <button
                                        key={option.id}
                                        type="button"
                                        className={classNames('rounded-full px-4 py-1.5 text-sm font-bold', {
                                            'bg-danger text-primaryBottom': option.style === 'danger',
                                            'bg-main text-primaryBottom': option.style !== 'danger',
                                        })}
                                        onClick={() =>
                                            inputRequest &&
                                            onRespond({ requestId: inputRequest.requestId, optionId: option.id })
                                        }
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                        {inputRequest?.allowFreeform ? (
                            <form
                                className="ml-[21px] flex gap-2"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    if (!inputRequest || !freeformText.trim()) return;
                                    onRespond({ requestId: inputRequest.requestId, text: freeformText.trim() });
                                }}
                            >
                                <input
                                    className="flex-1 rounded-full border border-line bg-transparent px-3 py-1.5 text-sm text-main outline-none placeholder:text-second focus:border-line focus:outline-none focus:ring-0"
                                    value={freeformText}
                                    onChange={(event) => setFreeformText(event.target.value)}
                                    placeholder={t`Reply`}
                                />
                                <button
                                    type="submit"
                                    disabled={!freeformText.trim()}
                                    className={classNames('rounded-full px-3 py-1.5 text-sm disabled:opacity-40', {
                                        'border border-line font-medium text-main hover:bg-lightBg disabled:hover:bg-transparent':
                                            isQuestion,
                                        'bg-lightBg font-bold text-main': !isQuestion,
                                    })}
                                >
                                    <Trans>Send</Trans>
                                </button>
                            </form>
                        ) : null}
                    </>
                ) : inputAnswer ? (
                    isQuestion ? (
                        <div className="ml-[21px] flex items-center gap-2.5 px-2 py-1.5 text-sm text-main">
                            <span
                                className="flex size-4 shrink-0 items-center justify-center rounded-full border border-main"
                                aria-hidden
                            >
                                <span className="size-1.5 rounded-full bg-main" />
                            </span>
                            <span className="whitespace-pre-wrap leading-5">{inputAnswer}</span>
                        </div>
                    ) : (
                        <div className="ml-[21px]">
                            <span className="inline-block rounded-full bg-lightBg px-4 py-1.5 text-sm font-bold text-main">
                                {inputAnswer}
                            </span>
                        </div>
                    )
                ) : null}
            </div>
        );
    }

    const isRunning = part.state === 'input-streaming' || part.state === 'input-available';
    const isError = part.state === 'output-error' || part.state === 'output-denied';
    const errorText =
        part.state === 'output-error'
            ? part.errorText.trim() || t`Failed`
            : part.state === 'output-denied'
              ? part.approval.reason?.trim() || t`Denied`
              : undefined;
    const model = toolRowModel(
        part.toolName,
        part.input,
        part.state === 'output-available' ? part.output : undefined,
        errorText,
    );

    const summaryText = toolRowDetail(model);
    const expandable = !isRunning && model.output !== null;

    return (
        <div className="flex flex-col" data-state={isRunning ? 'running' : undefined}>
            <div className="flex h-6 w-full items-center gap-2">
                <button
                    type="button"
                    className={classNames('group flex h-6 min-w-0 flex-1 items-center text-left', {
                        'cursor-default': !expandable,
                    })}
                    onClick={() => expandable && setExpanded((current) => !current)}
                >
                    <span
                        className={classNames(
                            'flex min-w-0 max-w-full items-center',
                            isRunning ? css.pulse : undefined,
                        )}
                    >
                        <span className="relative flex size-3.5 shrink-0 items-center justify-center" aria-hidden>
                            <span
                                className={classNames(
                                    'inline-flex transition-opacity',
                                    isError ? 'text-danger' : 'text-second',
                                    expandable ? (expanded ? 'opacity-0' : 'opacity-100 group-hover:opacity-0') : '',
                                )}
                            >
                                {isError ? (
                                    <span className="block size-2.5 rounded-full bg-danger" />
                                ) : (
                                    TOOL_ICONS[model.icon]
                                )}
                            </span>
                            {expandable ? (
                                <ChevronDownIcon
                                    width={14}
                                    height={14}
                                    className={classNames(
                                        'absolute inset-0 m-auto text-second transition-opacity',
                                        expanded ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                                    )}
                                />
                            ) : null}
                        </span>
                        <span className="ml-1.5 shrink-0 text-xs text-second">{model.title}</span>
                        {!expanded && summaryText ? (
                            <>
                                <span className="mx-2 size-0.5 shrink-0 rounded-full bg-second" aria-hidden />
                                <span
                                    className={classNames(
                                        'min-w-0 truncate text-xs',
                                        isError ? 'text-danger' : 'text-second',
                                    )}
                                >
                                    {summaryText}
                                </span>
                            </>
                        ) : null}
                    </span>
                </button>
                {previewUrl && previewExpired ? (
                    <span className="shrink-0 text-xs text-danger">
                        <Trans>This preview has expired</Trans>
                    </span>
                ) : previewUrl ? (
                    <button
                        type="button"
                        disabled={isOpeningPreview}
                        aria-busy={isOpeningPreview}
                        className={classNames(
                            'flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-lightBg px-2 text-xs font-bold text-main',
                            isOpeningPreview ? 'cursor-wait opacity-70' : 'hover:bg-line',
                        )}
                        onClick={() => {
                            if (isOpeningPreview) return;
                            setIsOpeningPreview(true);
                            void fetchSandboxPreviewLiveness(previewUrl)
                                .then((status) => {
                                    if (status === 'expired') {
                                        setClickedExpired(true);
                                        return;
                                    }
                                    requestHostOpenMediaViewer(previewUrl, previewTitle);
                                })
                                .catch(() => undefined)
                                .finally(() => {
                                    setIsOpeningPreview(false);
                                });
                        }}
                    >
                        {isOpeningPreview ? (
                            <span className="inline-flex size-3 shrink-0 animate-spin">
                                <LoadingIcon size={12} animate={false} />
                            </span>
                        ) : (
                            <EyeIcon width={12} height={12} />
                        )}
                        {isOpeningPreview ? t`Opening...` : t`Open Preview`}
                    </button>
                ) : null}
            </div>

            {expanded && expandable && model.output ? (
                <div className="ml-[21px] mt-1 max-h-36 overflow-y-auto text-xs">
                    <span className={classNames('break-all', isError ? 'text-danger' : 'text-second')}>
                        {model.output}
                    </span>
                </div>
            ) : null}
        </div>
    );
});
