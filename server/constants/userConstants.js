const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  AUDITOR: 'auditor',
  STUDENT: 'student',
});

const USER_STATUS = Object.freeze({
  ACTIVE: 'active',
});

// Chosen at sign-up; same keys as the Codivia tool.
const ORGANIZATION = Object.freeze({ TYPES: Object.freeze(['college', 'company', 'other']), MAX_LENGTH: 120 });

const STUDENT_ID = Object.freeze({
  COUNTER_KEY: 'students',
  PREFIX: 'STU-',
  DIGITS: 5,
});

module.exports = { USER_ROLES, USER_STATUS, ORGANIZATION, STUDENT_ID };
