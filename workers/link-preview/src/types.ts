export interface LinkPreview {
    url: string;
    host: string;
    title: string;
    description: string;
}

export interface ScrapedLinkMetadata {
    ogTitle?: string;
    twitterTitle?: string;
    titleTag?: string;
    heading?: string;
    ogDescription?: string;
    twitterDescription?: string;
    metaDescription?: string;
    bodyText?: string;
}
