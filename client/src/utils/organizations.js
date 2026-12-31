// College / company / other: the dropdown on sign-up. Same keys as the server and the Codivia tool.
export const ORGANIZATION_TYPES = [
  { key: 'college', label: 'College', nameLabel: 'College name', placeholder: 'ABC College' },
  { key: 'company', label: 'Company', nameLabel: 'Company name', placeholder: 'ABC Healthcare' },
  { key: 'other', label: 'Other', nameLabel: 'Organization or occupation', placeholder: 'Hospital, freelancer, self-learner' },
]
export const ORGANIZATION_MAX_LENGTH = 120

export const organizationTypeOf = (key) => ORGANIZATION_TYPES.find((type) => type.key === key) || null
