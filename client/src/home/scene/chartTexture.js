import * as THREE from 'three'

// Draws the sheet on the clipboard: a printed, de-identified clinical chart for one department,
// with empty code boxes waiting to be filled and an orange "free trial" stamp. Portrait, 1200 × 1600.

const W = 1200
const H = 1600
const ORANGE = '#F26722'
const INK = '#1C1916'
const MUTED = '#8A8079'
const RULE = '#E4DCD3'
const FONT = '"Inter", "Segoe UI", Arial, sans-serif'
const MONO = '"JetBrains Mono", "Consolas", monospace'

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

// Grey bars standing in for body text (too small to read on the clipboard anyway).
const textLines = (ctx, x, y, widths) => {
  ctx.fillStyle = '#CFC6BC'
  widths.forEach((w, i) => {
    roundRect(ctx, x, y + i * 34, w, 13, 6.5)
    ctx.fill()
  })
  return y + widths.length * 34
}

const fitText = (ctx, text, maxWidth, size, weight = 800) => {
  let fontSize = size
  ctx.font = `${weight} ${fontSize}px ${FONT}`
  while (ctx.measureText(text).width > maxWidth && fontSize > 34) {
    fontSize -= 2
    ctx.font = `${weight} ${fontSize}px ${FONT}`
  }
  return fontSize
}

export function createChartTexture(departmentName = 'Clinical department', maxAnisotropy = 8) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Paper with a faint warm grain
  ctx.fillStyle = '#FBF8F4'
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 2200; i += 1) {
    ctx.fillStyle = `rgba(120, 100, 80, ${Math.random() * 0.035})`
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2)
  }

  // Letterhead (top area sits under the clip, so content starts lower)
  ctx.fillStyle = ORANGE
  ctx.beginPath()
  ctx.arc(110, 250, 20, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = INK
  ctx.font = `800 34px ${FONT}`
  ctx.fillText('CODIVIA', 146, 262)
  ctx.fillStyle = MUTED
  ctx.font = `600 22px ${MONO}`
  ctx.textAlign = 'right'
  ctx.fillText('CLINICAL CHART · PRACTICE COPY', W - 90, 260)
  ctx.textAlign = 'left'
  ctx.fillStyle = RULE
  ctx.fillRect(90, 300, W - 180, 3)

  // Department + patient banner
  ctx.fillStyle = ORANGE
  ctx.font = `700 24px ${MONO}`
  ctx.fillText('DEPARTMENT', 90, 370)
  ctx.fillStyle = INK
  const size = fitText(ctx, departmentName, W - 180, 64)
  ctx.font = `800 ${size}px ${FONT}`
  ctx.fillText(departmentName, 90, 370 + size + 18)

  const bannerY = 500
  roundRect(ctx, 90, bannerY, W - 180, 96, 18)
  ctx.fillStyle = '#F1EAE2'
  ctx.fill()
  ctx.font = `600 24px ${MONO}`
  ctx.fillStyle = MUTED
  ctx.fillText('PATIENT', 122, bannerY + 40)
  ctx.fillText('ENCOUNTER', 520, bannerY + 40)
  ctx.fillText('STATUS', 850, bannerY + 40)
  ctx.font = `700 26px ${FONT}`
  ctx.fillStyle = INK
  ctx.fillText('[DE-IDENTIFIED]', 122, bannerY + 76)
  ctx.fillText('Trial · 01', 520, bannerY + 76)
  ctx.fillStyle = '#1F9D61'
  ctx.fillText('Ready to code', 850, bannerY + 76)

  // Note sections
  let y = 660
  ;[
    ['History of present illness', [940, 1000, 880, 620]],
    ['Exam & diagnostics', [980, 900, 760]],
    ['Assessment & plan', [1000, 940, 540]],
  ].forEach(([title, widths]) => {
    ctx.fillStyle = INK
    ctx.font = `800 28px ${FONT}`
    ctx.fillText(title, 90, y)
    y = textLines(ctx, 90, y + 26, widths) + 36
  })

  // Highlighted evidence on the assessment
  ctx.fillStyle = 'rgba(242,103,34,0.22)'
  ctx.fillRect(84, y - 140, 620, 26)

  // Code boxes
  const boxY = H - 300
  ctx.fillStyle = RULE
  ctx.fillRect(90, boxY - 40, W - 180, 3)
  ;[
    ['ICD-10-CM', 90],
    ['CPT®', 90 + 350],
    ['HCPCS', 90 + 700],
  ].forEach(([label, x]) => {
    ctx.fillStyle = MUTED
    ctx.font = `700 22px ${MONO}`
    ctx.fillText(label, x, boxY)
    roundRect(ctx, x, boxY + 18, 320, 92, 16)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#D9CFC4'
    ctx.stroke()
  })
  // a code being written in, with the cursor
  ctx.fillStyle = ORANGE
  ctx.font = `800 40px ${MONO}`
  ctx.fillText('R07.9', 120, boxY + 78)
  ctx.fillRect(250, boxY + 42, 4, 46)

  // "Free trial" rubber stamp
  ctx.save()
  ctx.translate(W - 290, 820)
  ctx.rotate(-0.22)
  ctx.globalAlpha = 0.82
  ctx.strokeStyle = ORANGE
  ctx.lineWidth = 8
  roundRect(ctx, -170, -70, 340, 140, 22)
  ctx.stroke()
  ctx.lineWidth = 3
  roundRect(ctx, -156, -56, 312, 112, 14)
  ctx.stroke()
  ctx.fillStyle = ORANGE
  ctx.textAlign = 'center'
  ctx.font = `900 50px ${FONT}`
  ctx.fillText('FREE TRIAL', 0, 8)
  ctx.font = `700 22px ${MONO}`
  ctx.fillText('NO PHI · PRACTICE', 0, 44)
  ctx.restore()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = maxAnisotropy
  return texture
}
