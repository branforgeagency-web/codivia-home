const Package = require('../models/Package');
const Department = require('../models/Department');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const { PACKAGE_STATUS, DEFAULT_CURRENCY } = require('../constants/packageConstants');
const { countChartsByDept } = require('./chartCountService');

const PUBLIC_FIELDS =
  'name badge chartCount price mrp description highlightNote features accessDays ctaLabel footnote featured';
const DEPARTMENT_FIELDS = 'name description icon image group order isActive';
// Archived departments (hidden in codivia-tool) are not shown or counted here either.
const OPEN_DEPARTMENT = { isActive: { $ne: false }, archivedAt: null };
const CHEAPEST_FIRST = { price: 1, _id: 1 };

const activeFilter = (extra = {}) => ({ status: PACKAGE_STATUS.ACTIVE, deletedAt: null, ...extra });

const calculateDiscountPercent = (price, mrp) => {
  if (!mrp || !price || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};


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

// A package is a number of charts: the student chooses them in Codivia, from any department and level.
const toPackageDTO = (pkg, availableCharts) => ({
  id: pkg._id.toString(),
  name: pkg.name || '',
  badge: pkg.badge || '',
  chartCount: pkg.chartCount ?? 0,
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
  // Sold only while there are enough charts to choose from.
  isAvailable: availableCharts >= (pkg.chartCount ?? 0),
});

// Charts in departments that are open to students.
const countAvailableCharts = async () => {
  const ids = await Department.distinct('_id', OPEN_DEPARTMENT);
  return [...(await countChartsByDept(ids)).values()].reduce((sum, count) => sum + count, 0);
};

const listActivePackages = async () => {
  const [packages, availableCharts] = await Promise.all([
    Package.find(activeFilter(), PUBLIC_FIELDS).sort(CHEAPEST_FIRST).lean(),
    countAvailableCharts(),
  ]);
  const results = packages.map((pkg) => toPackageDTO(pkg, availableCharts));
  return { results, totalResults: results.length, currency: DEFAULT_CURRENCY };
};

// A package on sale, for checkout.
const getPurchasablePackage = async (packageId) => {
  const pkg = await Package.findOne(activeFilter({ _id: packageId })).lean();
  if (!pkg) throw ApiError.notFound('This package is no longer available.', ERROR_CODES.PACKAGE_NOT_FOUND);
  if (!(pkg.chartCount >= 1) || (await countAvailableCharts()) < pkg.chartCount) {
    throw ApiError.badRequest('This package cannot be purchased right now.', ERROR_CODES.PACKAGE_NOT_PURCHASABLE);
  }
  return pkg;
};

// Every active department, also those without charts yet (chartCount 0, shown as "Coming soon").
const listPublicDepartments = async () => {
  const departments = await Department.find(OPEN_DEPARTMENT, DEPARTMENT_FIELDS)
    .sort({ order: 1, _id: 1 })
    .lean();
  const chartCounts = await countChartsByDept(departments.map((department) => department._id));

  const results = departments.map((department) => {
    const { id, ...rest } = toDepartmentDTO(department);
    return { key: id, ...rest, chartCount: chartCounts.get(department._id) || 0 };
  });

  return { results, totalResults: results.length };
};


module.exports = {
  listActivePackages,
  listPublicDepartments,
  getPurchasablePackage,
};
