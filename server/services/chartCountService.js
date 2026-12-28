const Chart = require('../models/Chart');

// { "CARDIO" => 600, ... } for the given departments.
const countChartsByDept = async (deptIds) => {
  const ids = [...new Set(deptIds.filter(Boolean))];
  if (!ids.length) return new Map();
  const rows = await Chart.aggregate([{ $match: { dept: { $in: ids } } }, { $group: { _id: '$dept', count: { $sum: 1 } } }]);
  return new Map(rows.map(({ _id, count }) => [_id, count]));
};

module.exports = { countChartsByDept };
