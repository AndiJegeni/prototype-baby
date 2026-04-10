/**
 * Computes the diff between current edited files and the original imported files.
 * Returns only the changes needed for a GitHub commit.
 */

const SCAFFOLDER_INJECTED_PATTERNS = [
  'runtimeTrackerScript',
  '<!-- runtime-tracker -->',
  'window.__runtimeTracker',
]

function isScaffolderInjectedChange(currentCode, originalCode) {
  if (!originalCode) return false
  // If the only difference is the runtime tracker injection, skip it
  for (const pattern of SCAFFOLDER_INJECTED_PATTERNS) {
    if (currentCode.includes(pattern) && !originalCode.includes(pattern)) {
      // Check if removing the pattern makes them equal
      const stripped = currentCode.replace(new RegExp(`.*${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*\\n?`, 'g'), '')
      if (stripped.trim() === originalCode.trim()) return true
    }
  }
  return false
}

export function computeChangedFiles(currentFiles, originalFiles) {
  const changes = {
    added: {},
    modified: {},
    deleted: [],
  }

  if (!currentFiles || !originalFiles) return changes

  // Find added and modified files
  for (const [path, fileObj] of Object.entries(currentFiles)) {
    const code = typeof fileObj === 'string' ? fileObj : fileObj?.code
    if (code == null) continue

    // Skip binary files
    if (fileObj?.binary) continue

    const originalEntry = originalFiles[path]
    const originalCode = originalEntry
      ? (typeof originalEntry === 'string' ? originalEntry : originalEntry?.code)
      : undefined

    if (originalEntry?.binary) continue

    if (originalCode === undefined) {
      // New file — but skip scaffolder-generated files
      if (!path.includes('runtimeTracker')) {
        changes.added[path] = code
      }
    } else if (code !== originalCode) {
      // Modified — skip if only scaffolder injection changed
      if (!isScaffolderInjectedChange(code, originalCode)) {
        changes.modified[path] = code
      }
    }
  }

  // Find deleted files
  for (const [path, fileObj] of Object.entries(originalFiles)) {
    if (fileObj?.binary) continue
    if (!(path in currentFiles)) {
      changes.deleted.push(path)
    }
  }

  return changes
}

export function hasChanges(changes) {
  return (
    Object.keys(changes.added).length > 0 ||
    Object.keys(changes.modified).length > 0 ||
    changes.deleted.length > 0
  )
}

export function countChanges(changes) {
  return (
    Object.keys(changes.added).length +
    Object.keys(changes.modified).length +
    changes.deleted.length
  )
}
