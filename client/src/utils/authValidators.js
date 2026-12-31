import { ORGANIZATION_MAX_LENGTH, organizationTypeOf } from './organizations.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
// Same phone and password rules as the server and the Codivia tool.
const PHONE_PATTERN = /^(?:\+91|91|0)?[6-9]\d{9}$/
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/
const PASSWORD_MAX_BYTES = 72

export const validateEmail = (email) => {
  const value = email.trim()
  if (!value) return 'Email is required.'
  if (!EMAIL_PATTERN.test(value)) return 'Please enter a valid email address.'
  return null
}

export const validateNewPassword = (password) => {
  if (!password) return 'Password is required.'
  if (password.length < 8) return 'Password must be at least 8 characters.'
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return `Password cannot exceed ${PASSWORD_MAX_BYTES} characters.`
  if (!STRONG_PASSWORD.test(password)) {
    return 'Use an uppercase letter, a lowercase letter, a number and a special character.'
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
  const value = phone.replace(/[\s()-]/g, '')
  if (!value) return 'Phone is required.'
  return PHONE_PATTERN.test(value) ? null : 'Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9).'
}

// Optional, but once a type is chosen the name is needed.
const validateOrganization = (typeKey, name) => {
  const type = organizationTypeOf(typeKey)
  if (!type) return null
  const { length } = name.trim()
  if (length < 2) return `Please enter your ${type.nameLabel.toLowerCase()}.`
  return length > ORGANIZATION_MAX_LENGTH ? `${type.nameLabel} cannot exceed ${ORGANIZATION_MAX_LENGTH} characters.` : null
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

export const validateSignUp = ({ name, email, password, phone, organizationType, organization, agreeTerms }) =>
  collectErrors({
    name: validateName(name),
    email: validateEmail(email),
    password: validateNewPassword(password),
    phone: validatePhone(phone),
    organization: validateOrganization(organizationType, organization),
    agreeTerms: agreeTerms ? null : 'Please accept the terms to continue.',
  })
