/**
 * Diff utilities (standalone - no AI/backend)
 */

export function parseDiff(diff) {
  const lines = diff.split('\n')
  const operations = []
  let oldLine = 0
  let newLine = 0

  for (const line of lines) {
    if (line.startsWith('---') || line.startsWith('+++') || line.startsWith('diff')) continue

    if (line.startsWith('@@')) {
      const match = line.match(/@@ -(\d+),?\d* \+(\d+),?\d* @@/)
      if (match) {
        oldLine = parseInt(match[1])
        newLine = parseInt(match[2])
      }
      continue
    }

    if (line.startsWith('-')) {
      operations.push({ type: 'remove', line: line.slice(1), oldLineNumber: oldLine++ })
    } else if (line.startsWith('+')) {
      operations.push({ type: 'add', line: line.slice(1), newLineNumber: newLine++ })
    } else if (line.startsWith(' ') || line === '') {
      operations.push({ type: 'context', line: line.slice(1) || '', oldLineNumber: oldLine++, newLineNumber: newLine++ })
    }
  }

  return operations
}

export function applyDiff(content, diff) {
  const operations = parseDiff(diff)
  const lines = content.split('\n')
  const result = []
  let lineIndex = 0

  for (const op of operations) {
    while (lineIndex < (op.oldLineNumber || op.newLineNumber) - 1) {
      result.push(lines[lineIndex])
      lineIndex++
    }

    switch (op.type) {
      case 'context':
        result.push(lines[lineIndex])
        lineIndex++
        break
      case 'remove':
        lineIndex++
        break
      case 'add':
        result.push(op.line)
        break
    }
  }

  while (lineIndex < lines.length) {
    result.push(lines[lineIndex])
    lineIndex++
  }

  return result.join('\n')
}

function toCssProperty(prop) {
  return prop.replace(/([A-Z])/g, '-$1').toLowerCase()
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function applyInlineStyleByText(html, selector, cssProperty, value, textContent) {
  const [tag] = selector.split('.')
  const matchText = escapeRegex(textContent.trim().slice(0, 20))
  if (!matchText) return null

  const tagPattern = new RegExp(
    `(<${escapeRegex(tag)})(\\s[^>]*)?(>)([^<]*${matchText})`,
    'i'
  )

  const match = html.match(tagPattern)
  if (!match) return null

  const tagStart = match[1]
  const attrs = match[2] || ''
  const close = match[3]
  const content = match[4]

  if (/style\s*=\s*"/i.test(attrs)) {
    const updatedAttrs = attrs.replace(
      /style\s*=\s*"([^"]*)"/i,
      (_, existingStyle) => {
        const cleaned = existingStyle.replace(
          new RegExp(`${escapeRegex(cssProperty)}\\s*:[^;]+;?`, 'g'),
          ''
        ).trim()
        const sep = cleaned && !cleaned.endsWith(';') ? '; ' : ' '
        const newStyle = cleaned ? `${cleaned}${sep}${cssProperty}: ${value};` : `${cssProperty}: ${value};`
        return `style="${newStyle}"`
      }
    )
    return html.replace(match[0], `${tagStart}${updatedAttrs}${close}${content}`)
  } else {
    return html.replace(match[0], `${tagStart}${attrs} style="${cssProperty}: ${value};"${close}${content}`)
  }
}

export function applyStyleChange(html, elementSelector, property, newValue, textContent) {
  const cssProperty = toCssProperty(property)

  if (textContent) {
    const result = applyInlineStyleByText(html, elementSelector, cssProperty, newValue, textContent)
    if (result) return result
  }

  const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi
  let modified = false

  let result = html.replace(styleRegex, (match, cssContent) => {
    const selectorRegex = new RegExp(
      `(${escapeRegex(elementSelector)}\\s*\\{[^}]*)${escapeRegex(cssProperty)}\\s*:\\s*[^;]+;`,
      'gi'
    )

    if (selectorRegex.test(cssContent)) {
      modified = true
      const newCss = cssContent.replace(
        new RegExp(`(${escapeRegex(elementSelector)}\\s*\\{[^}]*)${escapeRegex(cssProperty)}\\s*:\\s*[^;]+;`, 'gi'),
        `$1${cssProperty}: ${newValue};`
      )
      return match.replace(cssContent, newCss)
    }

    const selectorBlockRegex = new RegExp(
      `(${escapeRegex(elementSelector)}\\s*\\{)([^}]*)`,
      'gi'
    )

    if (selectorBlockRegex.test(cssContent)) {
      modified = true
      const newCss = cssContent.replace(
        new RegExp(`(${escapeRegex(elementSelector)}\\s*\\{)([^}]*)`, 'gi'),
        `$1$2  ${cssProperty}: ${newValue};\n`
      )
      return match.replace(cssContent, newCss)
    }

    return match
  })

  if (!modified) {
    const firstStyleMatch = result.match(/<style[^>]*>([\s\S]*?)<\/style>/i)
    if (firstStyleMatch) {
      const newRule = `\n${elementSelector} {\n  ${cssProperty}: ${newValue};\n}\n`
      result = result.replace(
        firstStyleMatch[0],
        firstStyleMatch[0].replace('</style>', `${newRule}</style>`)
      )
    } else {
      const headEnd = result.indexOf('</head>')
      if (headEnd !== -1) {
        const styleBlock = `<style>\n${elementSelector} {\n  ${cssProperty}: ${newValue};\n}\n</style>\n`
        result = result.slice(0, headEnd) + styleBlock + result.slice(headEnd)
      }
    }
  }

  return result
}

export function diffToMonacoEdits(diff) {
  const operations = parseDiff(diff)
  const edits = []

  for (const op of operations) {
    if (op.type === 'remove') {
      edits.push({
        range: { startLineNumber: op.oldLineNumber, startColumn: 1, endLineNumber: op.oldLineNumber + 1, endColumn: 1 },
        text: ''
      })
    } else if (op.type === 'add') {
      edits.push({
        range: { startLineNumber: op.newLineNumber, startColumn: 1, endLineNumber: op.newLineNumber, endColumn: 1 },
        text: op.line + '\n'
      })
    }
  }

  return edits
}

// Stubs for AI features (not available in standalone)
export async function generateStyleDiff() { return null }
export async function generateBatchDiffs() { return null }

export default { generateStyleDiff, generateBatchDiffs, parseDiff, applyDiff, diffToMonacoEdits }
