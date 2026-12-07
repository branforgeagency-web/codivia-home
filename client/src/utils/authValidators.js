const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^\+?\d{7,15}$/

export const validateEmail = (email) => {
  const value = email.trim()
  if (!value) return 'Email is required.'
  if (!EMAIL_PATTERN.test(value)) return 'Please enter a valid email address.'
  return null
}

export const validateNewPassword = (password) => {
  if (!password) return 'Password is required.'
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (password.length > 128) return 'Password cannot exceed 128 characters.'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain at least one letter and one number.'
  }
  return null
}

export const validateName = (name) => {
  const value = name.trim()
  if (!value) return 'Name is required.'
  if (value.length < 2) return 'Name must be at least 2 characters.'
  if (value.length > 100) return 'Name cannot exceed 100 characters.'
  return null
}

export const validatePhone = (phone) => {
  const value = phone.replace(/[\s-]/g, '')
  if (!value) return null
  return PHONE_PATTERN.test(value) ? null : 'Please enter a valid phone number.'
}

const collectErrors = (checks) =>
  Object.entries(checks).reduce((errors, [field, message]) => {
    if (message) errors[field] = message
    return errors
  }, {})

export const validateSignIn = ({ email, password }) =>
  collectErrors({
    email: validateEmail(email),
    password: password ? null : 'Password is required.',
  })

export const validateSignUp = ({ name, email, password, phone, organization, agreeTerms }) =>
  collectErrors({
    name: validateName(name),
    email: validateEmail(email),
    password: validateNewPassword(password),
    phone: validatePhone(phone),
    organization: organization.trim().length > 150 ? 'Organization cannot exceed 150 characters.' : null,
    agreeTerms: agreeTerms ? null : 'Please accept the terms to continue.',
  })
