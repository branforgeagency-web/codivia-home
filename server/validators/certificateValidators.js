const rules = require('./rules');
const { CERTIFICATE_NUMBER_PATTERN, STUDENT_ID_PATTERN } = require('../constants/certificateConstants');

const upper = (value) => value.toUpperCase();

const verifyByNumberSchema = {
  certificateNo: {
    rules: [rules.required('Certificate number'), rules.pattern('Certificate number', CERTIFICATE_NUMBER_PATTERN)],
    sanitize: upper,
  },
};

const verifyByStudentSchema = {
  studentId: {
    rules: [rules.required('Student ID'), rules.pattern('Student ID', STUDENT_ID_PATTERN)],
    sanitize: upper,
  },
  name: {
    rules: [rules.required('Full name'), rules.string('Full name'), rules.minLength('Full name', 2), rules.maxLength('Full name', 100)],
  },
};

module.exports = { verifyByNumberSchema, verifyByStudentSchema };
