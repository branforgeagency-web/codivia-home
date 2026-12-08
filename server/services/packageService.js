const Package = require('../models/Package');
const Department = require('../models/Department');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const { PACKAGE_STATUS, DEFAULT_CURRENCY } = require('../constants/packageConstants');
const { countChartsByDept, countChartsByDeptLevel, chartsFor, blockCount, listBlocksForUser, normalizeLevel } = require('./chartBlockService');

const PUBLIC_FIELDS =
  'name badge dept chartCount level price mrp description highlightNote features accessDays ctaLabel footnote featured';
const DEPARTMENT_FIELDS = 'name description icon image group order isActive';
const CHEAPEST_FIRST = { price: 1, _id: 1 };

const activeFilter = (extra = {}) => ({ status: PACKAGE_STATUS.ACTIVE, deletedAt: null, ...extra });

const calculateDiscountPercent = (price, mrp) => {
  if (!mrp || !price || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};

// "beginner" -> "Beginner", "upper_intermediate" -> "Upper Intermediate"
const toLevelLabel = (level) =>
  level ? level.replace(/[_-]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()) : '';

// null when no image was uploaded, so clients fall back to the icon.
const toImageDTO = (image) =>
  image?.url
    ? {
        key: image.key || '',
        url: image.url,
        name: image.name || '',
        size: image.size ?? 0,
        mimeType: image.mimeType || '',
      }
    : null;

const toDepartmentDTO = (department) =>
  department
    ? {
        id: department._id,
        name: department.name || '',
        description: department.description || '',
        icon: department.icon || '',
        image: toImageDTO(department.image),
        group: department.group || '',
      }
    : null;

const toPackageDTO = (pkg, departmentsById, chartCounts) => ({
  id: pkg._id.toString(),
  name: pkg.name || '',
  badge: pkg.badge || '',
  dept: pkg.dept || '',
  department: toDepartmentDTO(departmentsById.get(pkg.dept)),
  chartCount: pkg.chartCount ?? 0,
  level: pkg.level || '',
  levelLabel: toLevelLabel(pkg.level),
  price: pkg.price ?? 0,
  mrp: pkg.mrp && pkg.mrp > (pkg.price ?? 0) ? pkg.mrp : null,
  discountPercent: calculateDiscountPercent(pkg.price, pkg.mrp),
  description: pkg.description || '',
  highlightNote: pkg.highlightNote || '',
  features: pkg.features || [],
  accessDays: pkg.accessDays ?? 0,
  ctaLabel: pkg.ctaLabel || '',
  footnote: pkg.footnote || '',
  featured: Boolean(pkg.featured),
  // How many charts exist for this department + level, and how many full packs that makes.
  availableCharts: chartsFor(chartCounts, pkg.dept, pkg.level),
  blockCount: blockCount(chartsFor(chartCounts, pkg.dept, pkg.level), pkg.chartCount ?? 0),
});

const loadDepartmentsById = async (deptIds) => {
  const ids = [...new Set(deptIds.filter(Boolean))];
  if (!ids.length) return new Map();
  const departments = await Department.find({ _id: { $in: ids } }, DEPARTMENT_FIELDS).lean();
  return new Map(departments.map((department) => [department._id, department]));
};

const findPackages = async (filter) => {
  const packages = await Package.find(activeFilter(filter), PUBLIC_FIELDS).sort(CHEAPEST_FIRST).lean();
  const deptIds = packages.map((pkg) => pkg.dept);
  const [departmentsById, chartCounts] = await Promise.all([loadDepartmentsById(deptIds), countChartsByDeptLevel(deptIds)]);
  return packages.map((pkg) => toPackageDTO(pkg, departmentsById, chartCounts));
};

const getPackageBlocks = async ({ userId, packageId }) => {
  const pkg = await Package.findOne(activeFilter({ _id: packageId }), 'name dept level chartCount accessDays price').lean();
  if (!pkg) throw ApiError.notFound('This package is no longer available.', ERROR_CODES.PACKAGE_NOT_FOUND);

  const { totalCharts, blocks } = await listBlocksForUser({ userId, pkg });
  return {
    package: {
      id: pkg._id.toString(),
      name: pkg.name || '',
      dept: pkg.dept || '',
      level: normalizeLevel(pkg.level),
      levelLabel: toLevelLabel(normalizeLevel(pkg.level)),
      chartCount: pkg.chartCount ?? 0,
      accessDays: pkg.accessDays ?? 0,
      price: pkg.price ?? 0,
    },
    totalCharts,
    blocks,
    currency: DEFAULT_CURRENCY,
  };
};

const listActivePackages = async ({ dept } = {}) => {
  const results = await findPackages(dept ? { dept } : {});
  return { results, totalResults: results.length, currency: DEFAULT_CURRENCY };
};

const listDepartmentsWithPackages = async () => {
  const summaries = await Package.aggregate([
    { $match: activeFilter({ dept: { $nin: [null, ''] } }) },
    { $group: { _id: '$dept', packages: { $sum: 1 }, fromPrice: { $min: '$price' } } },
  ]);

  const departmentsById = await loadDepartmentsById(summaries.map((summary) => summary._id));
  const results = summaries
    .map((summary) => ({ summary, department: departmentsById.get(summary._id) }))
    .filter(({ department }) => department && department.isActive !== false)
    .sort((a, b) => (a.department.order ?? 0) - (b.department.order ?? 0))
    .map(({ summary, department }) => ({
      ...toDepartmentDTO(department),
      packages: summary.packages,
      fromPrice: summary.fromPrice ?? 0,
    }));

  return { results, totalResults: results.length, currency: DEFAULT_CURRENCY };
};

// Every active department that has charts, whether or not it has packages.
const listPublicDepartments = async () => {
  const departments = await Department.find({ isActive: { $ne: false } }, DEPARTMENT_FIELDS)
    .sort({ order: 1, _id: 1 })
    .lean();
  const chartCounts = await countChartsByDept(departments.map((department) => department._id));

  const results = departments
    .map((department) => {
      const { id, ...rest } = toDepartmentDTO(department);
      return { key: id, ...rest, chartCount: chartCounts.get(department._id) || 0 };
    })
    .filter((department) => department.chartCount > 0);

  return { results, totalResults: results.length };
};

const getDepartmentPackages = async (deptId) => {
  const department = await Department.findById(deptId, DEPARTMENT_FIELDS).lean();
  if (!department) throw ApiError.notFound('Department not found', ERROR_CODES.DEPARTMENT_NOT_FOUND);

  const results = await findPackages({ dept: deptId });
  return {
    department: toDepartmentDTO(department),
    results,
    totalResults: results.length,
    currency: DEFAULT_CURRENCY,
  };
};

module.exports = {
  listActivePackages,
  listDepartmentsWithPackages,
  listPublicDepartments,
  getDepartmentPackages,
  getPackageBlocks,
};
