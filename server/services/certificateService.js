const Certificate = require('../models/Certificate');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');

// One answer for every miss, so nobody can learn which student IDs exist or whose name was close.
const noMatch = () =>
  ApiError.notFound('No certificate matches these details.', ERROR_CODES.CERTIFICATE_NOT_FOUND);

// Ignores case, punctuation, spacing and word order: "Kumar, Rahul" is "rahul kumar".
const nameKey = (name) =>
  String(name || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .sort()
    .join(' ');

// Only what is printed on the certificate. Never the email, phone or any internal id.
const toPublicView = (certificate) => ({
  certificateNo: certificate.certificateNo,
  studentName: certificate.studentName,
  kind: certificate.kind || 'coding',
  deptName: certificate.deptName,
  elements: certificate.elements || [],
  worked: certificate.worked,
  avg: certificate.avg,
  issuedAt: certificate.issuedAt,
});

const toResult = (certificates) => ({
  certificates: certificates.map(toPublicView),
  verifiedAt: new Date().toISOString(),
});

const verifyByNumber = async ({ certificateNo }) => {
  const certificate = await Certificate.findOne({ certificateNo }).lean();
  if (!certificate) throw noMatch();
  return toResult([certificate]);
};

// The student ID alone is never enough: the full name must match too.
const verifyByStudent = async ({ studentId, name }) => {
  const certificates = await Certificate.find({ studentCode: studentId }).sort({ issuedAt: -1, _id: 1 }).lean();
  const wanted = nameKey(name);
  if (!wanted || !certificates.some((certificate) => nameKey(certificate.studentName) === wanted)) throw noMatch();
  return toResult(certificates);
};

module.exports = { verifyByNumber, verifyByStudent, nameKey };
