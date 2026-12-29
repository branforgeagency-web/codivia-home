export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })
