/** Tiny className joiner – avoids a dependency for a one-liner. */
export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')
