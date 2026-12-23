import {
  FaAllergies,
  FaAmbulance,
  FaAssistiveListeningSystems,
  FaBaby,
  FaBone,
  FaBrain,
  FaClipboardList,
  FaEye,
  FaFemale,
  FaHeartbeat,
  FaHospital,
  FaLungs,
  FaNotesMedical,
  FaProcedures,
  FaRibbon,
  FaStethoscope,
  FaSyringe,
  FaUserMd,
  FaVial,
  FaVirus,
  FaWheelchair,
  FaXRay,
} from 'react-icons/fa'
import { GiKidneys, GiStomach } from 'react-icons/gi'

// Department name/key → icon. First match wins, so more specific words come first.
const RULES = [
  [/cardio|heart/, FaHeartbeat],
  [/ortho|bone|spine/, FaBone],
  [/radiolog|imaging|x-?ray/, FaXRay],
  [/\bed\b|emergency|trauma/, FaAmbulance],
  [/evaluation|management|\be\s*&?\s*m\b/, FaClipboardList],
  [/internal|family|general medicine|primary/, FaStethoscope],
  [/neuro|psych|mental/, FaBrain],
  [/onco|cancer/, FaRibbon],
  [/pediatric|paediatric|neonat/, FaBaby],
  [/\bob\b|obgyn|gyn|obstetric|matern/, FaFemale],
  [/pulmo|lung|respirat/, FaLungs],
  [/ophthal|eye|optom/, FaEye],
  [/anesth|anaesth/, FaSyringe],
  [/endocrin|diabet|lab|patholog/, FaVial],
  [/infect/, FaVirus],
  [/physical|rehab|pm\s*&?\s*r|pmr/, FaWheelchair],
  [/nephro|urolog|kidney|renal/, GiKidneys],
  [/gastro|\bgi\b|digest/, GiStomach],
  [/derma|skin/, FaAllergies],
  [/\bent\b|otolaryng|\bear/, FaAssistiveListeningSystems],
  [/surg/, FaUserMd],
  [/inpatient|\bip\b|drg/, FaProcedures],
  [/ambulator|outpatient|clinic/, FaHospital],
]

export const departmentIcon = (dept) => {
  const text = `${dept?.name || ''} ${dept?.id || ''}`.toLowerCase().replace(/_/g, ' ')
  return RULES.find(([pattern]) => pattern.test(text))?.[1] || FaNotesMedical
}
