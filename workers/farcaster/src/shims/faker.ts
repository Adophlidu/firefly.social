// Stand-in for @faker-js/faker, aliased in wrangler.jsonc.
//
// @farcaster/core builds a few test factories at module scope, so importing it
// calls faker 7 APIs (faker.datatype.number, ...) that faker 9+ removed. The
// workspace pins faker to a patched 10.x for GHSA-qxc2-j82w-r537, which made
// every import of @farcaster/core throw. Only the members @farcaster/core
// touches are implemented, and none of the generated values reach a response.

interface Range {
    min?: number;
    max?: number;
}

const ALPHANUMERIC = '0123456789abcdefghijklmnopqrstuvwxyz';

function number(options: number | Range = {}) {
    const { min = 0, max = 99999 } = typeof options === 'number' ? { max: options } : options;
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function alphaNumeric(count = 1) {
    return Array.from({ length: count }, () => ALPHANUMERIC[number({ max: ALPHANUMERIC.length - 1 })]).join('');
}

function between(from: string | number | Date, to: string | number | Date) {
    return new Date(number({ min: new Date(from).getTime(), max: new Date(to).getTime() }));
}

export const faker = {
    datatype: {
        number,
        datetime({ min = 0, max = Date.now() }: Range = {}) {
            return between(min, max);
        },
    },
    date: { between },
    helpers: {
        arrayElement<T>(values: readonly T[]) {
            return values[number({ max: values.length - 1 })];
        },
    },
    internet: {
        url() {
            return `https://${alphaNumeric(8)}.example`;
        },
    },
    lorem: {
        sentence(wordCount = 5) {
            return Array.from({ length: wordCount }, () => alphaNumeric(5)).join(' ');
        },
    },
    random: { alphaNumeric },
};
