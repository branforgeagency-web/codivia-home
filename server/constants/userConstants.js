const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  AUDITOR: 'auditor',
  STUDENT: 'student',
});

const USER_STATUS = Object.freeze({
  ACTIVE: 'active',
});

const STUDENT_ID = Object.freeze({
  COUNTER_KEY: 'students',
  PREFIX: 'STU-',
  DIGITS: 5,
});

module.exports = { USER_ROLES, USER_STATUS, STUDENT_ID };
