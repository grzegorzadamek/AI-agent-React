export const formatDate = (date: string | null, locale: string) =>
  date
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(date),
      )
    : '—'
