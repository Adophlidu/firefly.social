import { t } from '@lingui/core/macro';

/** The library name for an artifact kind. `other` is the type filter's bucket for kinds we don't list. */
export function artifactKindLabel(kind: string): string {
    switch (kind) {
        case 'image':
            return t`Image`;
        case 'pdf':
            return t`PDF`;
        case 'spreadsheet':
            return t`Spreadsheet`;
        case 'document':
            return t`Document`;
        case 'presentation':
            return t`Presentation`;
        case 'html':
            return t`Web page`;
        case 'text':
            return t`Text`;
        case 'data':
            return t`Data`;
        case 'other':
            return t`Other`;
        default:
            return t`File`;
    }
}
