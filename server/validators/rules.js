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

// Same password and phone rules as the Codivia tool: one account works in both.
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;
const strongPassword = () => (value) =>
  isBlank(value) || STRONG_PASSWORD.test(String(value))
    ? null
    : 'Password must include an uppercase letter, a lowercase letter, a number and a special character.';

// bcrypt reads only the first 72 bytes.
const maxBytes = (label, max) => (value) =>
  isBlank(value) || Buffer.byteLength(String(value), 'utf8') <= max ? null : `${label} cannot exceed ${max} characters.`;

const PHONE_INDIA = /^(?:\+91|91|0)?([6-9]\d{9})$/;
const phoneDigits = (value) => (PHONE_INDIA.exec(String(value ?? '').replace(/[\s()-]/g, '')) || [])[1] || null;
const phone = () => (value) =>
  isBlank(value) || phoneDigits(value)
    ? null
    : 'Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9).';
// Stored in one format: "+91 98765 43210".
const formatPhone = (value) => {
  const digits = phoneDigits(value);
  return digits ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : null;
};

const boolean = (label) => (value) =>
  value === undefined || typeof value === 'boolean' ? null : `${label} must be true or false.`;

const oneOf = (label, allowed) => (value) =>
  isBlank(value) || allowed.includes(value) ? null : `${label} must be one of: ${allowed.join(', ')}.`;

const pattern = (label, regex) => (value) =>
  isBlank(value) || (typeof value === 'string' && regex.test(value)) ? null : `${label} is invalid.`;

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;
const objectId = (label) => pattern(label, OBJECT_ID_PATTERN);

module.exports = {
  pattern,
  objectId,
  required,
  string,
  minLength,
  maxLength,
  email,
  maxBytes,
  strongPassword,
  phone,
  formatPhone,
  boolean,
  oneOf,
};
