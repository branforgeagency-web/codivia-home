const Counter = require('../models/Counter');
const { STUDENT_ID } = require('../constants/userConstants');

const nextSequence = async (key) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
};

const nextStudentId = async () => {
  const seq = await nextSequence(STUDENT_ID.COUNTER_KEY);
  return `${STUDENT_ID.PREFIX}${String(seq).padStart(STUDENT_ID.DIGITS, '0')}`;
};

module.exports = { nextSequence, nextStudentId };
