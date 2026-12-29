// Certificates are issued by the Codivia tool; this server only reads them.
// Same number format as the tool's config/certificates.js (no 0/O/1/I/L).
const CERTIFICATE_NUMBER_PATTERN = /^CDV-\d{4}-[2-9A-HJKMNP-Z]{8}$/i;
const STUDENT_ID_PATTERN = /^STU-\d{5,10}$/i;

// Limits for the public verification page. Student IDs run in sequence, so wrong guesses are
// counted per visitor and also per student ID (guessing from many networks at once).
const VERIFY_LIMITS = Object.freeze({
  windowMinutes: 15,
  maxPerVisitor: 60,
  maxFailedPerVisitor: 10,
  studentWindowMinutes: 60,
  maxFailedPerStudent: 10,
});

module.exports = { CERTIFICATE_NUMBER_PATTERN, STUDENT_ID_PATTERN, VERIFY_LIMITS };
