'use client';

import 'swiper/css';

import { useRouter } from '@bprogress/next';
import type { SocialSourceInURL } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import type { LayoutProps } from '@dimensiondev/types';
import { Modal } from '@dimensiondev/ui/Modal';
import { NotFoundError } from '@dimensiondev/utils/error';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { useSuspenseQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation.js';
import { use } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { PreviewMediaModalContent } from '#/modals/PreviewMediaModal/PreviewMediaModalContent.js';

interface Props extends LayoutProps<{
    id: string;
    index: string;
    source: SocialSourceInURL;
}> {}

export default function Page(props: Props) {
    const { id: postId, index, source } = use(props.params);

    const router = useRouter();
    const isMedium = useIsMedium();
    const currentSource = resolveSocialSource(source);

    const { data: post } = useSuspenseQuery({
        queryKey: [currentSource, 'post-detail', postId],
        queryFn: async () => {
            try {
                if (!postId) return;

                const provider = resolveSocialMediaProvider(currentSource);
                const post = await provider.getPostById(postId);
                if (!post) notFound();

                return post;
            } catch (error) {
                if (error instanceof NotFoundError) notFound();
                throw error;
            }
        },
        // The image data of the post will not be changed.
        staleTime: STALE_TIMES.INFINITY,
    });

    return (
        <Modal open disableDialogClose={false} enableBackdrop={false} onClose={() => router.back()}>
            <div
                className="preview-actions fixed inset-0 flex transform-none bg-black/90 bg-opacity-90 outline-none transition-all"
                onClick={isMedium ? () => router.back() : undefined}
            >
                <PreviewMediaModalContent
                    post={post}
                    source={currentSource}
                    index={Number.isNaN(+index) ? 0 : +index}
                    onClose={() => router.back()}
                />
            </div>
        </Modal>
    );
}
