const rules = require('./rules');

const optionalTrimmed = (value) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text || null;
};

const registerSchema = {
  name: {
    rules: [rules.required('Name'), rules.string('Name'), rules.minLength('Name', 2), rules.maxLength('Name', 100)],
    sanitize: (value) => String(value).trim().replace(/\s+/g, ' '),
  },
  email: {
    rules: [rules.required('Email'), rules.string('Email'), rules.email(), rules.maxLength('Email', 254)],
    sanitize: (value) => String(value).trim().toLowerCase(),
  },
  password: {
    rules: [
      rules.required('Password'),
      rules.string('Password'),
      rules.minLength('Password', 8),
      rules.maxLength('Password', 128),
      rules.strongPassword(),
    ],
  },
  phone: {
    rules: [rules.string('Phone'), rules.phone()],
    sanitize: (value) => (optionalTrimmed(value) ? String(value).replace(/[\s-]/g, '') : null),
  },
  organization: {
    rules: [rules.string('Organization'), rules.maxLength('Organization', 150)],
    sanitize: optionalTrimmed,
  },
};

const loginSchema = {
  email: {
    rules: [rules.required('Email'), rules.string('Email'), rules.email()],
    sanitize: (value) => String(value).trim().toLowerCase(),
  },
  password: {
    rules: [rules.required('Password'), rules.string('Password'), rules.maxLength('Password', 128)],
  },
  rememberMe: {
    rules: [rules.boolean('Remember me')],
    sanitize: (value) => value !== false,
  },
};

const refreshSchema = {
  refreshToken: {
    rules: [rules.string('Refresh token')],
    sanitize: optionalTrimmed,
  },
};

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
};
