import { FIREFLY_LENS_V3_APP } from '@dimensiondev/constants/static';
import { SessionType } from '@dimensiondev/enums';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import dayjs from 'dayjs';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import type { Additional, Provider } from '#/providers/types/Frame.js';
import type { FrameSignaturePacket } from '#/providers/types/Lens.js';
import type { Index } from '#/types/frame.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/frames.ts#L74-L82
const LENS_SIGN_FRAME_ACTION_MUTATION = `
    mutation FireflyLensSignFrameAction($request: FrameEIP712Request!) {
        value: signFrameAction(request: $request) {
            signature
            signedTypedData {
                types {
                    frameData {
                        name
                        type
                    }
                }
                domain {
                    name
                    chainId
                    version
                    verifyingContract
                }
                value {
                    specVersion
                    url
                    buttonIndex
                    account
                    postId
                    inputText
                    state
                    transactionId
                    app
                    deadline
                }
            }
        }
    }
`;

interface LensFrameSignature {
    signature: string;
    signedTypedData: {
        types: { frameData: Array<{ name: string; type: string }> };
        domain: { name: string; chainId: number; version: string; verifyingContract: string };
        value: {
            specVersion: string;
            url: string;
            buttonIndex: number;
            account: string;
            postId: string;
            inputText: string;
            state: string;
            transactionId: string;
            app: string;
            deadline: number;
        };
    };
}

class FrameProvider implements Provider<FrameSignaturePacket> {
    async generateSignaturePacket(
        postId: string,
        frameUrl: string,
        index: Index,
        input?: string,
        additional?: Additional,
    ): Promise<FrameSignaturePacket> {
        const session = getSessionFromStorage(SessionType.Lens);
        if (!session) throw new Error('Profile not found');
        if (!session.identityToken) throw new Error('Credentials not found');

        const { value: result } = await queryLensGraphQL<
            { value: LensFrameSignature },
            { request: Record<string, string | number> }
        >('FireflyLensSignFrameAction', LENS_SIGN_FRAME_ACTION_MUTATION, {
            request: {
                transactionId: ETH_ZERO_ADDRESS,
                buttonIndex: index,
                inputText: input ?? '',
                account: safeEvmAddress(session.profileId),
                post: postId,
                app: safeEvmAddress(FIREFLY_LENS_V3_APP),
                specVersion: '1.1.0',
                url: frameUrl,
                state: additional?.state ?? '',
                deadline: dayjs(Date.now()).add(30, 'minute').unix(),
            },
        });

        const packet = {
            clientProtocol: 'lens@1.0.0',
            untrustedData: {
                identityToken: session.identityToken,
                unixTimestamp: dayjs(Date.now()).unix(),
                ...result.signedTypedData.value,
            },
            trustedData: {
                messageBytes: result.signature as string,
            },
        };

        return packet;
    }
}

export const LensFrameProvider = new FrameProvider();
