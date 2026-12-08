import { departments as departmentDetails } from '../data/departments.js'

const normalizeName = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')
const detailsByName = new Map(departmentDetails.map((detail) => [normalizeName(detail.name), detail]))

export const toTitle = (value) =>
  String(value || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())

// An API department (from /departments/public) shaped for the UI. `id` is the API key (e.g. ED_PRO),
// which is also what the package APIs expect. Code ranges come from the static notes when the name matches.
export const toDepartmentView = (department, position = 0) => {
  const detail = detailsByName.get(normalizeName(department.name)) || {}
  return {
    id: department.key,
    detailId: detail.id || department.key,
    index: String(position + 1).padStart(2, '0'),
    name: department.name,
    icon: department.icon,
    imageUrl: department.image?.url || '',
    group: department.group || 'other',
    charts: department.chartCount ?? 0,
    focus:
      department.description ||
      detail.focus ||
      `Practice real ${department.name} charts with ICD-10-CM, CPT® and HCPCS coding.`,
    icd: detail.icd || '—',
    cpt: detail.cpt || '—',
    hcpcs: detail.hcpcs || '—',
  }
}
