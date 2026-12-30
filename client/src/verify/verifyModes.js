import { certificateService } from '../api/index.js'

const text = (value) => value.trim().replace(/\s+/g, ' ')
const code = (value) => value.replace(/\s+/g, '').toUpperCase()

// The two ways to look a certificate up. Formats match the server's certificateConstants.js.
export const VERIFY_MODES = [
  {
    id: 'student',
    label: 'Student ID & name',
    submit: certificateService.verifyByStudent,
    fields: [
      {
        name: 'studentId',
        label: 'Student ID',
        placeholder: 'STU-00000',
        hint: 'Ask the candidate for their Codivia student ID.',
        clean: code,
        check: (value) => (/^STU-\d{5,10}$/.test(value) ? '' : 'Enter the ID in this format: STU-00000'),
        isCode: true,
      },
      {
        name: 'name',
        label: 'Full name',
        placeholder: 'As printed on the certificate',
        clean: text,
        check: (value) => (value.length >= 2 ? '' : 'Enter the full name printed on the certificate'),
      },
    ],
  },
  {
    id: 'number',
    label: 'Certificate number',
    submit: certificateService.verifyByNumber,
    fields: [
      {
        name: 'certificateNo',
        label: 'Certificate number',
        placeholder: 'CDV-2026-XXXXXXXX',
        hint: 'Printed at the bottom right of the certificate.',
        clean: code,
        check: (value) =>
          /^CDV-\d{4}-[2-9A-HJKMNP-Z]{8}$/.test(value) ? '' : 'Enter the full number in this format: CDV-2026-XXXXXXXX',
        isCode: true,
      },
    ],
  },
]

export const CODE_SET_LABELS = {
  ICD10CM: 'ICD-10-CM',
  ICD10PCS: 'ICD-10-PCS',
  EM: 'E/M',
  CPT: 'CPT®',
  HCPCS: 'HCPCS',
  DRG: 'MS-DRG',
  HCC: 'HCC',
  OASIS: 'OASIS/PDGM',
  MDS: 'MDS/PDPM',
  APC: 'APC',
  REVCODE: 'Rev Codes',
  MOD: 'Modifiers',
}
