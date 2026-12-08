const Chart = require('../models/Chart');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const { PAYMENT_STATUS, OPEN_PAYMENT_STATUSES } = require('../constants/paymentConstants');

/*
 * A package sells charts in fixed blocks of `chartCount`: block 1 = charts 1–30, block 2 = 31–60, ...
 * Chart numbers count within one department + level, ordered by the chart's `position`
 * (level "all" counts every chart of the department). Only full blocks are sold.
 */

const LEVEL_ALL = 'all';

const normalizeLevel = (level) => (level ? String(level).toLowerCase() : LEVEL_ALL);

const levelFilter = (level) => (normalizeLevel(level) === LEVEL_ALL ? {} : { difficulty: normalizeLevel(level) });

const countCharts = (dept, level) => Chart.countDocuments({ dept, ...levelFilter(level) });

// One query for many packages: { "CARDIO:beginner": 201, "CARDIO:all": 600, ... }
const countChartsByDeptLevel = async (deptIds) => {
  const ids = [...new Set(deptIds.filter(Boolean))];
  if (!ids.length) return new Map();

  const rows = await Chart.aggregate([
    { $match: { dept: { $in: ids } } },
    { $group: { _id: { dept: '$dept', level: '$difficulty' }, count: { $sum: 1 } } },
  ]);

  const counts = new Map();
  const add = (key, count) => counts.set(key, (counts.get(key) || 0) + count);
  rows.forEach(({ _id, count }) => {
    add(`${_id.dept}:${normalizeLevel(_id.level)}`, count);
    add(`${_id.dept}:${LEVEL_ALL}`, count);
  });
  return counts;
};

// { "CARDIO" => 600, ... } for the given departments.
const countChartsByDept = async (deptIds) => {
  const ids = [...new Set(deptIds.filter(Boolean))];
  if (!ids.length) return new Map();
  const rows = await Chart.aggregate([{ $match: { dept: { $in: ids } } }, { $group: { _id: '$dept', count: { $sum: 1 } } }]);
  return new Map(rows.map(({ _id, count }) => [_id, count]));
};

const chartsFor = (counts, dept, level) => counts.get(`${dept}:${normalizeLevel(level)}`) || 0;

const blockCount = (totalCharts, chartCount) => (chartCount > 0 ? Math.floor(totalCharts / chartCount) : 0);

const buildBlocks = (totalCharts, chartCount) =>
  Array.from({ length: blockCount(totalCharts, chartCount) }, (_, i) => ({
    block: i + 1,
    start: i * chartCount + 1,
    end: (i + 1) * chartCount,
  }));

const overlaps = (a, b) => a.start <= b.end && b.start <= a.end;

// Paid, unexpired chart ranges (and open orders) the student holds for this department + level.
const findHeldRanges = async (userId, dept, level) => {
  const now = new Date();
  const payments = await Payment.find(
    {
      user: userId,
      'packageSnapshot.dept': dept,
      'packageSnapshot.level': normalizeLevel(level),
      'packageSnapshot.chartStart': { $gte: 1 },
      $or: [
        { status: PAYMENT_STATUS.PAID, $or: [{ accessExpiresAt: null }, { accessExpiresAt: { $gt: now } }] },
        { status: PAYMENT_STATUS.PROCESSING },
      ],
    },
    'status packageSnapshot accessExpiresAt'
  ).lean();

  return payments.map((payment) => ({
    start: payment.packageSnapshot.chartStart,
    end: payment.packageSnapshot.chartEnd,
    pending: OPEN_PAYMENT_STATUSES.includes(payment.status),
    expiresAt: payment.accessExpiresAt,
  }));
};

const BLOCK_STATUS = Object.freeze({ AVAILABLE: 'available', OWNED: 'owned', PENDING: 'pending' });

const describeBlock = (block, held) => {
  const match = held.find((range) => overlaps(range, block));
  if (!match) return { ...block, status: BLOCK_STATUS.AVAILABLE, expiresAt: null };
  return {
    ...block,
    status: match.pending ? BLOCK_STATUS.PENDING : BLOCK_STATUS.OWNED,
    expiresAt: match.pending ? null : match.expiresAt,
  };
};

const listBlocksForUser = async ({ userId, pkg }) => {
  const level = normalizeLevel(pkg.level);
  const totalCharts = await countCharts(pkg.dept, level);
  const held = userId ? await findHeldRanges(userId, pkg.dept, level) : [];
  return {
    totalCharts,
    blocks: buildBlocks(totalCharts, pkg.chartCount).map((block) => describeBlock(block, held)),
  };
};

const unavailable = (message) => ApiError.conflict(message, ERROR_CODES.CHART_BLOCK_UNAVAILABLE);

// Server-side guard for checkout: the chosen block must exist, be full, and not be held already.
const resolvePurchasableBlock = async ({ userId, pkg, chartStart }) => {
  const size = Number(pkg.chartCount);
  const start = Number(chartStart);
  if (!size || !Number.isInteger(start) || start < 1 || (start - 1) % size !== 0) {
    throw ApiError.badRequest('Please choose a valid chart range.', ERROR_CODES.VALIDATION_FAILED);
  }

  const range = { start, end: start + size - 1 };
  const totalCharts = await countCharts(pkg.dept, pkg.level);
  if (range.end > totalCharts) {
    throw unavailable(`Charts ${range.start}–${range.end} are not available yet. Please choose another range.`);
  }

  const held = await findHeldRanges(userId, pkg.dept, pkg.level);
  const clash = held.find((existing) => overlaps(existing, range));
  if (clash && !clash.pending) {
    throw ApiError.conflict(
      `You already have charts ${clash.start}–${clash.end} unlocked. Please choose another range.`,
      ERROR_CODES.ALREADY_PURCHASED
    );
  }
  return { ...range, level: normalizeLevel(pkg.level) };
};

module.exports = {
  LEVEL_ALL,
  BLOCK_STATUS,
  normalizeLevel,
  countChartsByDept,
  countChartsByDeptLevel,
  chartsFor,
  blockCount,
  listBlocksForUser,
  resolvePurchasableBlock,
};
