export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })
