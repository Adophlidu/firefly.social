import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

export interface CardViewerImage {
    /** The full-size original; the lens shows it magnified. */
    src: string;
    alt: string;
}

export interface CardViewerModalOpenProps {
    /** Front first, then the back when there is one. */
    images: CardViewerImage[];
    /** The image shown first; defaults to 0. */
    index?: number;
    /** The card name, announced as the dialog title. */
    title?: string;
}

export type CardViewerModalRefType = SingletonModalRefCreator<CardViewerModalOpenProps>;

export const CardViewerModalRef = new SingletonModal<CardViewerModalOpenProps>();
