import type { PropMetadata } from '#/catalog/component-props.js';

export interface PropsTableProps {
    props: PropMetadata[];
}

export function PropsTable({ props }: PropsTableProps) {
    return (
        <div className="mt-10">
            <h3 className="mb-4 text-base font-semibold text-main">Props</h3>
            <div className="overflow-x-auto rounded-2xl border border-secondaryLine">
                <table className="w-full">
                    <thead>
                        <tr className="bg-lightBottom/30 border-b border-secondaryLine">
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-third">
                                Name
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-third">
                                Type
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-third">
                                Default
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-third">
                                Description
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {props.map((prop, index) => (
                            <tr
                                key={prop.name}
                                className={index !== props.length - 1 ? 'border-b border-secondaryLine' : ''}
                            >
                                <td className="px-4 py-3 align-top">
                                    <code className="font-mono text-sm font-medium text-main">{prop.name}</code>
                                </td>
                                <td className="px-4 py-3 align-top">
                                    <code className="font-mono text-xs text-second">{prop.type}</code>
                                </td>
                                <td className="px-4 py-3 align-top">
                                    {prop.default ? (
                                        <code className="font-mono text-xs text-third">{prop.default}</code>
                                    ) : (
                                        <span className="text-xs text-third">—</span>
                                    )}
                                </td>
                                <td className="px-4 py-3 align-top text-sm text-second">{prop.description}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
