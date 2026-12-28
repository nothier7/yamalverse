// Shared previews import match labels without ever rendering match dates.
// Defer the locale data until the first date, then reuse the formatter.
export function dateFormatter(locale: string, options: Intl.DateTimeFormatOptions) {
  let formatter: Intl.DateTimeFormat | undefined;
  return (value: Date) => (formatter ??= new Intl.DateTimeFormat(locale, options)).format(value);
}
