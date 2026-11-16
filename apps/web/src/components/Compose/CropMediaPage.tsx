'use client';

import { MediaSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { SubtractIcon } from '@dimensiondev/icons/SubtractIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cropImageFile } from '@dimensiondev/ui/image-crop/cropImageFile';
import {
    type CropPreset,
    DEFAULT_CROP_STATE,
    type ImageCropState,
    isIdentityCrop,
    MAX_CROP_ZOOM,
    MIN_CROP_ZOOM,
} from '@dimensiondev/ui/image-crop/cropMath';
import { ImageCropper } from '@dimensiondev/ui/image-crop/ImageCropper';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { useRouter, useSearch } from '@tanstack/react-router';
import { isEqual } from 'lodash-es';
import { memo, useEffect, useMemo, useState } from 'react';

import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { isCroppableImage } from '#/helpers/isCroppableImage.js';
import { isValidPostImage } from '#/helpers/validatePostFile.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { MediaObject } from '#/types/compose.js';

const ZOOM_STEP = 0.25;

function readString(search: object, key: string) {
    const value: unknown = Reflect.get(search, key);
    return typeof value === 'string' ? value : undefined;
}

function revokeLocalUrl(image: MediaObject) {
    const url = image.urls?.[MediaSource.Local];
    if (url) URL.revokeObjectURL(url);
}

async function applyCrop(image: MediaObject, state: ImageCropState): Promise<MediaObject> {
    const source = image.originalFile ?? image.file;
    if (isIdentityCrop(state)) {
        if (!image.originalFile) return image;
        return {
            ...image,
            file: source,
            mimeType: source.type,
            width: undefined,
            height: undefined,
            urls: { [MediaSource.Local]: URL.createObjectURL(source) },
            uploadIds: undefined,
            blobRef: undefined,
            originalFile: undefined,
            crop: undefined,
        };
    }
    const cropped = await cropImageFile(source, state);
    return {
        ...image,
        file: cropped.file,
        mimeType: cropped.file.type,
        width: cropped.width,
        height: cropped.height,
        urls: { [MediaSource.Local]: URL.createObjectURL(cropped.file) },
        uploadIds: undefined,
        blobRef: undefined,
        originalFile: source,
        crop: state,
    };
}

export const CropMediaPage = memo(function CropMediaPage() {
    const { t } = useLingui();
    const { history } = useRouter();
    const postId = useSearch({ strict: false, select: (search) => readString(search, 'postId') });
    const imageId = useSearch({ strict: false, select: (search) => readString(search, 'imageId') });

    const post = useComposeStateStore((state) => state.posts.find((x) => x.id === postId));
    const updateImages = useComposeStateStore((state) => state.updateImages);
    const { availableSources } = useCompositePost();

    const images = useMemo(() => (post?.images ?? []).filter(isCroppableImage), [post?.images]);
    const [index, setIndex] = useState(() =>
        Math.max(
            0,
            images.findIndex((x) => x.id === imageId),
        ),
    );
    // Only touched images get an entry, so a changed image list can't reset untouched crops
    const [drafts, setDrafts] = useState<Record<string, ImageCropState>>({});

    const position = Math.min(index, images.length - 1);
    const current = images[position];
    const state = current ? (drafts[current.id] ?? current.crop ?? DEFAULT_CROP_STATE) : DEFAULT_CROP_STATE;
    const setState = (next: ImageCropState) => {
        if (!current) return;
        setDrafts((prev) => ({ ...prev, [current.id]: next }));
    };

    // Preview from the uncropped bytes so every edit starts from the full image
    const currentFile = current ? (current.originalFile ?? current.file) : undefined;
    const [preview, setPreview] = useState<{ file: File; url: string }>();
    useEffect(() => {
        if (!currentFile) return;
        const url = URL.createObjectURL(currentFile);
        setPreview({ file: currentFile, url });
        return () => URL.revokeObjectURL(url);
    }, [currentFile]);
    const currentSrc = preview && preview.file === currentFile ? preview.url : undefined;

    const goBack = () => history.back();

    const [{ loading }, save] = useAsyncFn(async () => {
        if (!postId) return;
        const changed = images.flatMap((image) => {
            const draft = drafts[image.id];
            return draft && !isEqual(draft, image.crop ?? DEFAULT_CROP_STATE) ? [{ image, draft }] : [];
        });

        let results: MediaObject[];
        try {
            results = await Promise.all(changed.map(({ image, draft }) => applyCrop(image, draft)));
        } catch (error) {
            enqueueErrorMessage(t`Failed to crop the image.`, { error });
            return;
        }
        // Each entry pairs a store image with what replaces it; unchanged ones come back as-is
        const pairs = changed.map(({ image }, i) => ({ before: image, after: results[i] ?? image }));
        const replaced = pairs.filter(({ before, after }) => before !== after);

        // Re-encoding can push a file past the size limit checked when it was attached
        const invalid = replaced.map(({ after }) => isValidPostImage(availableSources, after.file)).find(Boolean);
        if (invalid) {
            replaced.forEach(({ after }) => revokeLocalUrl(after));
            enqueueErrorMessage(invalid, { noReport: true });
            return;
        }

        if (replaced.length) {
            const replacements = new Map(replaced.map(({ after }) => [after.id, after]));
            updateImages((prev) => prev.map((image) => replacements.get(image.id) ?? image), postId);
            // Only a previous crop output is safe to revoke; an original upload's URL may be shared
            replaced.forEach(({ before }) => {
                if (before.originalFile) revokeLocalUrl(before);
            });
        }
        history.back();
    }, [postId, images, drafts, availableSources, updateImages, history, t]);

    const presets: Array<{ value: CropPreset; label: string }> = [
        {
            value: 'original',
            label: t({
                id: 'crop-preset-original',
                message: 'Original',
                comment: 'Image crop preset: keep the aspect ratio',
            }),
        },
        {
            value: 'wide',
            label: t({ id: 'crop-preset-wide', message: 'Wide', comment: 'Image crop preset: 16:9 frame' }),
        },
        {
            value: 'square',
            label: t({ id: 'crop-preset-square', message: 'Square', comment: 'Image crop preset: 1:1 frame' }),
        },
    ];

    const setZoom = (zoom: number) =>
        setState({ ...state, zoom: Math.min(MAX_CROP_ZOOM, Math.max(MIN_CROP_ZOOM, zoom)) });

    return (
        <>
            <div className="relative flex shrink-0 items-center justify-between pt-safe">
                <ModalTitle
                    title={
                        <div className="text-left">
                            <Trans>Crop media</Trans>
                        </div>
                    }
                    enableClose={false}
                    enableBack
                    buttonDisabled={loading}
                    onBack={goBack}
                    wideActions
                    actions={
                        <>
                            {images.length > 1 ? (
                                <>
                                    <IconButton
                                        icon={ArrowLeftIcon}
                                        label={t`Previous`}
                                        shape="circle"
                                        className="text-main"
                                        disabled={position <= 0 || loading}
                                        onClick={() => setIndex(position - 1)}
                                    />
                                    <IconButton
                                        icon={ArrowRightIcon}
                                        label={t`Next`}
                                        shape="circle"
                                        className="text-main"
                                        disabled={position >= images.length - 1 || loading}
                                        onClick={() => setIndex(position + 1)}
                                    />
                                </>
                            ) : null}
                            <ActionButton size="sm" className="min-w-0" loading={loading} onClick={save}>
                                <Trans>Save</Trans>
                            </ActionButton>
                        </>
                    }
                />
            </div>
            {current && currentSrc ? (
                <ImageCropper
                    key={current.id}
                    className="h-[min(60vh,520px)] bg-black/80"
                    src={currentSrc}
                    alt={current.file.name}
                    state={state}
                    onChange={setState}
                />
            ) : (
                <div className="h-[min(60vh,520px)] bg-black/80" />
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 pb-safe-or-3">
                <div className="flex items-center gap-1">
                    {presets.map((preset) => (
                        <button
                            key={preset.value}
                            type="button"
                            disabled={!current || loading}
                            className={cn(
                                'h-8 rounded-full px-3 text-medium font-bold transition-colors hover:bg-lightBg',
                                state.preset === preset.value ? 'text-highlight' : 'text-secondary',
                            )}
                            aria-pressed={state.preset === preset.value}
                            onClick={() => setState({ ...state, preset: preset.value })}
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
                <div className="flex min-w-[200px] flex-1 items-center gap-2">
                    <IconButton
                        icon={SubtractIcon}
                        label={t`Zoom out`}
                        className="text-main"
                        disabled={!current || loading || state.zoom <= MIN_CROP_ZOOM}
                        onClick={() => setZoom(state.zoom - ZOOM_STEP)}
                    />
                    <input
                        type="range"
                        aria-label={t`Zoom`}
                        className="h-1.5 flex-1 cursor-pointer accent-highlight"
                        min={MIN_CROP_ZOOM}
                        max={MAX_CROP_ZOOM}
                        step={0.01}
                        value={state.zoom}
                        disabled={!current || loading}
                        onChange={(event) => setZoom(Number(event.target.value))}
                    />
                    <IconButton
                        icon={AddIcon}
                        label={t`Zoom in`}
                        className="text-main"
                        disabled={!current || loading || state.zoom >= MAX_CROP_ZOOM}
                        onClick={() => setZoom(state.zoom + ZOOM_STEP)}
                    />
                </div>
            </div>
        </>
    );
});
