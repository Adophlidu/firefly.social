import { Source } from '@dimensiondev/enums';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import {
    ArrowsRightLeftIcon,
    ArrowTrendingUpIcon,
    BanknotesIcon,
    BuildingStorefrontIcon,
    ChartBarIcon,
    ChatBubbleBottomCenterTextIcon,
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
    ScaleIcon,
    SparklesIcon,
    Square3Stack3DIcon,
    TagIcon,
    UserIcon,
    WalletIcon,
} from '@heroicons/react/24/outline';

type ToolRowIcon =
    | 'market'
    | 'chain'
    | 'trade'
    | 'social'
    | 'wallet'
    | 'search'
    | 'read'
    | 'others'
    | 'etherscan'
    | 'okx'
    | 'cli'
    | 'farcaster'
    | 'lens'
    | 'x'
    | 'sandbox'
    | 'readFile'
    | 'writeFile'
    | 'todo'
    | 'quotes'
    | 'metadata'
    | 'exchange'
    | 'sentiment'
    | 'markets'
    | 'allowance'
    | 'rescue'
    | 'liquidity'
    | 'identity'
    | 'connection'
    | 'walletList'
    | 'walletTx'
    | 'signMessage'
    | 'signTypedData'
    | 'signTx'
    | 'sendTx'
    | 'grep'
    | 'glob'
    | 'image'
    | 'skill';

interface ToolEntry {
    name: string;
    title: string;
    icon: ToolRowIcon;
    brand?: boolean;
}

interface ToolGroup {
    label: string;
    description: string;
    tools: ToolEntry[];
}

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

export type ChatToolRowIcon = ToolRowIcon;

export function ChatToolIcon({ icon, size }: { icon: ToolRowIcon; size: number }) {
    switch (icon) {
        case 'market':
            return <ArrowTrendingUpIcon width={size} height={size} />;
        case 'chain':
            return <CircleStackIcon width={size} height={size} />;
        case 'trade':
            return <ArrowsRightLeftIcon width={size} height={size} />;
        case 'social':
            return <UserIcon width={size} height={size} />;
        case 'wallet':
            return <BanknotesIcon width={size} height={size} />;
        case 'search':
            return <MagnifyingGlassIcon width={size} height={size} />;
        case 'read':
            return <GlobeAltIcon width={size} height={size} />;
        case 'others':
            return <SparklesIcon width={size} height={size} />;
        case 'etherscan':
            return <EtherscanIcon width={size} height={size} />;
        case 'okx':
            return <OkxIcon width={size} height={size} />;
        case 'cli':
            return <CommandLineIcon width={size} height={size} />;
        case 'farcaster':
            return <SocialSourceIcon source={Source.Farcaster} size={size} mono />;
        case 'lens':
            return <SocialSourceIcon source={Source.Lens} size={size} mono />;
        case 'x':
            return <SocialSourceIcon source={Source.Twitter} size={size} mono />;
        case 'sandbox':
            return <CubeTransparentIcon width={size} height={size} />;
        case 'readFile':
            return <DocumentTextIcon width={size} height={size} />;
        case 'writeFile':
            return <PencilSquareIcon width={size} height={size} />;
        case 'todo':
            return <ClipboardDocumentListIcon width={size} height={size} />;
        case 'quotes':
            return <CurrencyDollarIcon width={size} height={size} />;
        case 'metadata':
            return <TagIcon width={size} height={size} />;
        case 'exchange':
            return <BuildingStorefrontIcon width={size} height={size} />;
        case 'sentiment':
            return <ScaleIcon width={size} height={size} />;
        case 'markets':
            return <ChartBarIcon width={size} height={size} />;
        case 'allowance':
            return <LockClosedIcon width={size} height={size} />;
        case 'rescue':
            return <LifebuoyIcon width={size} height={size} />;
        case 'liquidity':
            return <Square3Stack3DIcon width={size} height={size} />;
        case 'identity':
            return <IdentificationIcon width={size} height={size} />;
        case 'connection':
            return <LinkIcon width={size} height={size} />;
        case 'walletList':
            return <WalletIcon width={size} height={size} />;
        case 'walletTx':
            return <ClockIcon width={size} height={size} />;
        case 'signMessage':
            return <ChatBubbleBottomCenterTextIcon width={size} height={size} />;
        case 'signTypedData':
            return <CodeBracketSquareIcon width={size} height={size} />;
        case 'signTx':
            return <DocumentCheckIcon width={size} height={size} />;
        case 'sendTx':
            return <PaperAirplaneIcon width={size} height={size} />;
        case 'grep':
            return <DocumentMagnifyingGlassIcon width={size} height={size} />;
        case 'glob':
            return <FolderIcon width={size} height={size} />;
        case 'image':
            return <PhotoIcon width={size} height={size} />;
        case 'skill':
            return <PuzzlePieceIcon width={size} height={size} />;
    }
}

const GROUPS: ToolGroup[] = [
    {
        label: 'Brand marks',
        description: 'Platform logos. okx_* / farcaster_* / lens_* / twitter_* prefixes share their brand mark.',
        tools: [
            { name: 'etherscan_request', title: 'Etherscan Request', icon: 'etherscan', brand: true },
            { name: 'okx_request', title: 'OKX Request', icon: 'okx', brand: true },
            { name: 'okx_*', title: 'OKX (other tools)', icon: 'okx', brand: true },
            { name: 'farcaster_*', title: 'Farcaster (any prefix)', icon: 'farcaster', brand: true },
            { name: 'lens_*', title: 'Lens (any prefix)', icon: 'lens', brand: true },
            { name: 'twitter_*', title: 'X (any prefix)', icon: 'x', brand: true },
        ],
    },
    {
        label: 'Market',
        description: 'Per-tool Heroicons. Unknown market tools fall back to ArrowTrendingUp.',
        tools: [
            { name: 'crypto_quotes_latest', title: 'Crypto Quotes Latest', icon: 'quotes', brand: true },
            { name: 'get_crypto_metadata', title: 'Get Crypto Metadata', icon: 'metadata', brand: true },
            { name: 'exchange_info', title: 'Exchange Info', icon: 'exchange', brand: true },
            { name: 'fear_and_greed_latest', title: 'Fear And Greed Latest', icon: 'sentiment', brand: true },
            { name: 'search_markets', title: 'Search Markets', icon: 'markets', brand: true },
        ],
    },
    {
        label: 'Chain',
        description: 'Per-tool Heroicons. Unknown chain tools fall back to CircleStack.',
        tools: [
            { name: 'erc20_allowance', title: 'Erc20 Allowance', icon: 'allowance', brand: true },
            { name: 'evm_transaction_rescue', title: 'Evm Transaction Rescue', icon: 'rescue', brand: true },
            { name: 'uniswap_v3_liquidity', title: 'Uniswap V3 Liquidity', icon: 'liquidity', brand: true },
        ],
    },
    {
        label: 'Social',
        description: 'Identity vs connection. Platform-prefixed tools use brand marks above.',
        tools: [
            { name: 'search_identity', title: 'Search Identity', icon: 'identity', brand: true },
            {
                name: 'firefly_get_account_connection',
                title: 'Get Account Connection',
                icon: 'connection',
                brand: true,
            },
        ],
    },
    {
        label: 'Wallet',
        description: 'List / balance / history / sign / send. Unknown wallet tools fall back to Banknotes.',
        tools: [
            { name: 'firefly_wallet_list', title: 'Wallet List', icon: 'walletList', brand: true },
            { name: 'firefly_wallet_balance', title: 'Wallet Balance', icon: 'wallet' },
            { name: 'firefly_wallet_transactions', title: 'Wallet Transactions', icon: 'walletTx', brand: true },
            { name: 'firefly_wallet_sign_message', title: 'Wallet Sign Message', icon: 'signMessage', brand: true },
            {
                name: 'firefly_wallet_sign_typed_data',
                title: 'Wallet Sign Typed Data',
                icon: 'signTypedData',
                brand: true,
            },
            { name: 'firefly_wallet_sign_transaction', title: 'Wallet Sign Transaction', icon: 'signTx', brand: true },
            { name: 'firefly_wallet_send_transaction', title: 'Wallet Send Transaction', icon: 'sendTx', brand: true },
        ],
    },
    {
        label: 'Search',
        description: 'Web search keeps MagnifyingGlass. Grep / glob get document and folder marks.',
        tools: [
            { name: 'web_search', title: 'Web Search', icon: 'search' },
            { name: 'grep', title: 'Grep', icon: 'grep', brand: true },
            { name: 'glob', title: 'Glob', icon: 'glob', brand: true },
        ],
    },
    {
        label: 'Read',
        description: 'Web fetch keeps GlobeAlt. Image and sandbox get dedicated marks.',
        tools: [
            { name: 'web_fetch', title: 'Web Fetch', icon: 'read' },
            { name: 'image_context', title: 'Image Context', icon: 'image', brand: true },
            { name: 'sandbox_preview', title: 'Preview Site', icon: 'sandbox', brand: true },
        ],
    },
    {
        label: 'Files & skills',
        description: 'Eve filesystem / todo / skill tools. Unclassified tools fall back to Sparkles.',
        tools: [
            { name: 'bash', title: 'Bash', icon: 'cli', brand: true },
            { name: 'read_file', title: 'Read File', icon: 'readFile', brand: true },
            { name: 'write_file', title: 'Write File', icon: 'writeFile', brand: true },
            { name: 'todo', title: 'Todo', icon: 'todo', brand: true },
            { name: 'load_skill', title: 'Load Skill', icon: 'skill', brand: true },
        ],
    },
];

function ToolRow({ tool }: { tool: ToolEntry }) {
    return (
        <li className="flex h-10 items-center gap-3 border-b border-line last:border-b-0">
            <span className="flex size-6 shrink-0 items-center justify-center text-second" aria-hidden>
                <ChatToolIcon icon={tool.icon} size={24} />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-main">{tool.title}</span>
            <code className="hidden shrink-0 text-xs text-third sm:block">{tool.name}</code>
            <span
                className={classNames(
                    'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
                    tool.brand ? 'bg-lightBg text-main' : 'bg-thirdMain text-third',
                )}
            >
                {tool.brand ? 'brand' : 'generic'}
            </span>
            <span className="w-28 shrink-0 text-right text-xs text-second">{tool.icon}</span>
        </li>
    );
}

/**
 * Inventory of chat tool-row icons (apps/chat ToolCallCard). Dedicated rows
 * use a per-tool glyph; generic rows still show the variant fallback.
 */
export function ChatToolIconsDemo() {
    return (
        <div className="flex w-full flex-col gap-8">
            {GROUPS.map((group) => (
                <section key={group.label}>
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                        <h3 className="text-sm font-semibold text-main">{group.label}</h3>
                        <span className="text-xs text-third">{group.tools.length}</span>
                    </div>
                    <p className="mb-3 text-xs text-second">{group.description}</p>
                    <ul className="w-full">
                        {group.tools.map((tool) => (
                            <ToolRow key={tool.name} tool={tool} />
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}
