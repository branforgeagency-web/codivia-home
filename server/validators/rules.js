const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

const required = (label) => (value) => (isBlank(value) ? `${label} is required.` : null);

const string = (label) => (value) =>
  isBlank(value) || typeof value === 'string' ? null : `${label} must be text.`;

const minLength = (label, min) => (value) =>
  isBlank(value) || String(value).trim().length >= min ? null : `${label} must be at least ${min} characters.`;

const maxLength = (label, max) => (value) =>
  isBlank(value) || String(value).length <= max ? null : `${label} cannot exceed ${max} characters.`;

const email = () => (value) =>
  isBlank(value) || EMAIL_PATTERN.test(String(value).trim()) ? null : 'Please provide a valid email address.';

const strongPassword = () => (value) => {
  if (isBlank(value)) return null;
  const text = String(value);
  if (!/[A-Za-z]/.test(text) || !/\d/.test(text)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
};

const phone = () => (value) =>
  isBlank(value) || /^\+?\d{7,15}$/.test(String(value).replace(/[\s-]/g, ''))
    ? null
    : 'Please provide a valid phone number.';

const boolean = (label) => (value) =>
  value === undefined || typeof value === 'boolean' ? null : `${label} must be true or false.`;

const oneOf = (label, allowed) => (value) =>
  isBlank(value) || allowed.includes(value) ? null : `${label} must be one of: ${allowed.join(', ')}.`;

module.exports = {
  required,
  string,
  minLength,
  maxLength,
  email,
  strongPassword,
  phone,
  boolean,
  oneOf,
};
