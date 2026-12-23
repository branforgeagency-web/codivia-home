import * as THREE from 'three'
import { sampleChart } from '../../data/codingDemo.js'

// Draws the tablet's screen: a compact Codivia coding workspace with the synthetic teaching chart
// (no real patient data). Drawn once on a 2D canvas and used as the screen texture.

const W = 1600
const H = 1100
const ORANGE = '#F26722'
const INK = '#1C1916'
const MUTED = '#8A8079'
const LINE = '#ECE5DE'
const FONT = '"Inter", "Segoe UI", Arial, sans-serif'

const roundRect = (ctx, x, y, w, h, r, fill) => {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
}

const wrap = (ctx, text, maxWidth) => {
  const lines = []
  let line = ''
  text.split(' ').forEach((word) => {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else line = next
  })
  if (line) lines.push(line)
  return lines
}

const codeRow = (ctx, y, step, code, label, done = true) => {
  roundRect(ctx, 1010, y, 540, 92, 18, '#FFFFFF')
  ctx.strokeStyle = LINE
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = MUTED
  ctx.font = `600 20px ${FONT}`
  ctx.fillText(step.toUpperCase(), 1036, y + 34)
  roundRect(ctx, 1036, y + 46, ctx.measureText(code).width + 120, 34, 10, done ? 'rgba(242,103,34,0.12)' : '#F2EEEA')
  ctx.fillStyle = done ? ORANGE : MUTED
  ctx.font = `800 24px ${FONT}`
  ctx.fillText(code, 1048, y + 71)
  ctx.fillStyle = INK
  ctx.font = `500 20px ${FONT}`
  ctx.fillText(label, 1048 + ctx.measureText(code).width + 30, y + 71)
  if (done) {
    ctx.beginPath()
    ctx.arc(1518, y + 46, 15, 0, Math.PI * 2)
    ctx.fillStyle = '#1F9D61'
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(1511, y + 46)
    ctx.lineTo(1516, y + 52)
    ctx.lineTo(1526, y + 40)
    ctx.stroke()
  }
}

export function createScreenTexture(maxAnisotropy = 8) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Window + top bar
  ctx.fillStyle = '#FBF8F5'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, 86)
  ctx.fillStyle = ORANGE
  ctx.beginPath()
  ctx.arc(52, 43, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 30px ${FONT}`
  ctx.fillText('CODIVIA', 84, 54)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = `500 24px ${FONT}`
  ctx.fillText('Coding Workspace  ·  Charge Review', 248, 53)
  roundRect(ctx, 1350, 22, 210, 42, 21, ORANGE)
  ctx.fillStyle = '#fff'
  ctx.font = `700 22px ${FONT}`
  ctx.fillText('SUBMIT', 1416, 51)

  // Patient banner
  ctx.fillStyle = '#F3EDE7'
  ctx.fillRect(0, 86, W, 84)
  ctx.fillStyle = INK
  ctx.font = `700 26px ${FONT}`
  ctx.fillText(sampleChart.patient, 50, 138)
  ctx.fillStyle = MUTED
  ctx.font = `600 22px ${FONT}`
  ctx.fillText(`${sampleChart.department} · Outpatient · ${sampleChart.id.toUpperCase()}`, 860, 138)

  // Note (left)
  roundRect(ctx, 40, 200, 930, 860, 22, '#FFFFFF')
  ctx.fillStyle = ORANGE
  ctx.fillRect(40, 200, 8, 70)
  ctx.fillStyle = INK
  ctx.font = `800 30px ${FONT}`
  ctx.fillText(sampleChart.title, 76, 248)
  let y = 310
  sampleChart.narrative.forEach((paragraph) => {
    const [label, ...rest] = paragraph.split(':')
    ctx.font = `700 23px ${FONT}`
    ctx.fillStyle = INK
    ctx.fillText(`${label}:`, 76, y)
    ctx.font = `400 23px ${FONT}`
    ctx.fillStyle = '#4A433D'
    wrap(ctx, rest.join(':').trim(), 840).forEach((text) => {
      y += 34
      ctx.fillText(text, 76, y)
    })
    y += 48
  })
  // highlighted evidence
  ctx.fillStyle = 'rgba(242,103,34,0.16)'
  ctx.fillRect(72, 330, 560, 34)

  // Coding panel (right)
  ctx.fillStyle = INK
  ctx.font = `800 28px ${FONT}`
  ctx.fillText('Coding', 1010, 240)
  ctx.fillStyle = MUTED
  ctx.font = `500 21px ${FONT}`
  ctx.fillText('Steps unlock in order', 1130, 240)
  codeRow(ctx, 270, '1 · E/M', 'None', 'at this visit')
  codeRow(ctx, 380, '2 · CPT', '29827', 'Arthroscopic RC repair')
  codeRow(ctx, 490, '3 · HCPCS', 'None', 'at this visit')
  codeRow(ctx, 600, '4 · ICD-10-CM', 'M75.121', 'Complete RC tear, right')
  codeRow(ctx, 710, '5 · Modifiers', 'RT', 'Right side')

  // Score ring
  roundRect(ctx, 1010, 830, 540, 230, 22, INK)
  ctx.lineWidth = 18
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.beginPath()
  ctx.arc(1110, 945, 62, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = ORANGE
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(1110, 945, 62, -Math.PI / 2, Math.PI * 1.5 - 0.0001)
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.font = `800 34px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('100', 1110, 957)
  ctx.textAlign = 'left'
  ctx.font = `800 30px ${FONT}`
  ctx.fillText('Every check passed', 1205, 925)
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = `500 22px ${FONT}`
  ctx.fillText('Ready for auditor review', 1205, 965)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = maxAnisotropy
  return texture
}
