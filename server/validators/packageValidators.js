const DEPT_ID_PATTERN = /^[A-Z0-9_]{1,20}$/;

const normalizeDeptId = (value) => String(value).trim().toUpperCase();

const deptId = ({ required = false } = {}) => (value) => {
  if (value === undefined || value === null || value === '') {
    return required ? 'Department id is required.' : null;
  }
  if (typeof value !== 'string' || !DEPT_ID_PATTERN.test(normalizeDeptId(value))) {
    return 'Department id must contain only letters, numbers or underscores (max 20).';
  }
  return null;
};

const listPackagesSchema = {
  dept: {
    rules: [deptId()],
    sanitize: (value) => (value ? normalizeDeptId(value) : undefined),
  },
};

const departmentParamsSchema = {
  deptId: {
    rules: [deptId({ required: true })],
    sanitize: normalizeDeptId,
  },
};

module.exports = { listPackagesSchema, departmentParamsSchema };
