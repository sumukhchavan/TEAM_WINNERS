/**
 * check-contrast.mjs — Automated WCAG AA Contrast Audit for KisanSetu Theme Tokens
 * Fails loudly (exit code 1) if any foreground/background token pair falls below:
 *   - 4.5:1 for normal text
 *   - 3.0:1 for large text / UI icons & borders
 */

const THEMES = {
  light: {
    '--bg': '#f6f5ee',
    '--surface': '#ffffff',
    '--surface-raised': '#ffffff',
    '--surface-muted': '#ebf0ea',
    '--text-primary': '#132a1c',
    '--text-secondary': '#23422f',
    '--text-muted': '#3a5946',
    '--primary': '#176646',
    '--primary-hover': '#0f4c34',
    '--text-on-primary': '#fbfcf9',
    '--accent': '#c47b00',
    '--accent-soft': '#fef3c7',
    '--accent-text': '#5c3700',
    '--success': '#157a3c',
    '--success-soft': '#dcfce7',
    '--success-text': '#114d28',
    '--warning': '#a85200',
    '--warning-soft': '#fef3c7',
    '--warning-text': '#663100',
    '--danger': '#b82820',
    '--danger-soft': '#fee2e2',
    '--danger-text': '#7a1914',
    '--info': '#0b6884',
    '--info-soft': '#dff2f8',
    '--info-text': '#084254',
    '--sidebar-bg': '#083526',
    '--sidebar-text': '#e2f1e6',
    '--sidebar-muted': '#a7cbb2',
  },
  dark: {
    '--bg': '#091510',
    '--surface': '#10231b',
    '--surface-raised': '#162e23',
    '--surface-muted': '#193529',
    '--text-primary': '#eef5f0',
    '--text-secondary': '#cbe0d1',
    '--text-muted': '#96bfa4',
    '--primary': '#2d9366',
    '--primary-hover': '#39ab78',
    '--text-on-primary': '#07130d',
    '--accent': '#f0a800',
    '--accent-soft': '#2c2004',
    '--accent-text': '#fde68a',
    '--success': '#34d378',
    '--success-soft': '#0a2e1a',
    '--success-text': '#86efac',
    '--warning': '#f5b027',
    '--warning-soft': '#2d1e04',
    '--warning-text': '#fcd34d',
    '--danger': '#f87171',
    '--danger-soft': '#331111',
    '--danger-text': '#fca5a5',
    '--info': '#38bdf8',
    '--info-soft': '#0a2836',
    '--info-text': '#bae6fd',
    '--sidebar-bg': '#061a12',
    '--sidebar-text': '#e2f1e6',
    '--sidebar-muted': '#8eb89c',
  },
}

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ]
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(c =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(hex1, hex2) {
  const l1 = luminance(hex1)
  const l2 = luminance(hex2)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

const PAIRS = [
  ['--text-primary', '--bg', 4.5, 'Primary text on page bg'],
  ['--text-secondary', '--bg', 4.5, 'Secondary text on page bg'],
  ['--text-muted', '--bg', 4.5, 'Muted text on page bg'],
  ['--text-primary', '--surface', 4.5, 'Primary text on card'],
  ['--text-secondary', '--surface', 4.5, 'Secondary text on card'],
  ['--text-muted', '--surface', 4.5, 'Muted text on card'],
  ['--text-primary', '--surface-muted', 4.5, 'Primary text on muted surface'],
  ['--text-secondary', '--surface-muted', 4.5, 'Secondary text on muted surface'],
  ['--text-muted', '--surface-muted', 4.5, 'Muted text on muted surface'],
  ['--text-on-primary', '--primary', 4.5, 'Button text on primary'],
  ['--text-on-primary', '--primary-hover', 4.5, 'Button text on primary hover'],
  ['--primary', '--surface', 3.0, 'Primary icon/accent on card'],
  ['--accent-text', '--accent-soft', 4.5, 'Accent badge text'],
  ['--success-text', '--success-soft', 4.5, 'Success badge text'],
  ['--warning-text', '--warning-soft', 4.5, 'Warning badge text'],
  ['--danger-text', '--danger-soft', 4.5, 'Danger badge text'],
  ['--info-text', '--info-soft', 4.5, 'Info badge text'],
  ['--sidebar-text', '--sidebar-bg', 4.5, 'Sidebar text'],
  ['--sidebar-muted', '--sidebar-bg', 4.5, 'Sidebar muted text'],
]

let failed = false
console.log('\n=== KisanSetu WCAG AA Contrast Audit ===\n')
for (const [mode, tokens] of Object.entries(THEMES)) {
  console.log(`--- ${mode.toUpperCase()} MODE ---`)
  for (const [fg, bg, minRatio, label] of PAIRS) {
    const ratio = contrast(tokens[fg], tokens[bg])
    const pass = ratio >= minRatio
    if (!pass) failed = true
    console.log(
      `${pass ? 'PASS' : 'FAIL'} | ${ratio.toFixed(2)}:1 (min ${minRatio}:1) | ${label} (${fg} ${tokens[fg]} on ${bg} ${tokens[bg]})`
    )
  }
  console.log('')
}

if (failed) {
  console.error('CONTRAST AUDIT FAILED: One or more token pairs are below WCAG AA!')
  process.exit(1)
}
console.log('ALL TOKEN PAIRS PASSED WCAG AA IN BOTH LIGHT AND DARK MODES!')
