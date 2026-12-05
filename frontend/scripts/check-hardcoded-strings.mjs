import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src')
const files = []

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name)
    if (entry.isDirectory()) collect(target)
    else if (entry.name.endsWith('.jsx') && !entry.name.includes('.test.')) files.push(target)
  }
}

collect(root)
const allowedDecorativeText = new Set(['folio', 'hub', 'foliohub', 'R', 'A', 'M'])
const violations = []

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8')
  const textNodes = source.matchAll(/>([^<>{}\n]+)</g)
  for (const match of textNodes) {
    const text = match[1].trim()
    if (!text || allowedDecorativeText.has(text) || !/\p{L}/u.test(text)) continue
    violations.push(`${path.relative(root, file)}: unkeyed JSX text "${text}"`)
  }
  const literalAttributes = source.matchAll(
    /\b(?:aria-label|alt|placeholder|title)=["']([^"']+)["']/g,
  )
  for (const match of literalAttributes) {
    violations.push(`${path.relative(root, file)}: unkeyed UI attribute "${match[1]}"`)
  }
}

if (violations.length) {
  console.error(violations.join('\n'))
  process.exitCode = 1
} else {
  console.log(`Checked ${files.length} JSX files; no unkeyed visible text found.`)
}
