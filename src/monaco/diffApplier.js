/**
 * Monaco Diff Applier
 * Utilities for applying diffs to Monaco editor with visual feedback
 */

/**
 * Apply a diff to Monaco editor with animations
 * @param {Object} editor - Monaco editor instance
 * @param {Array} edits - Monaco edit operations from diffToMonacoEdits
 * @param {Object} options - Options for the edit
 */
export function applyDiffToMonaco(editor, edits, options = {}) {
  const {
    animate = true,
    revealLine = true,
    decorationTimeout = 3000
  } = options

  if (!editor || !edits.length) return

  // Execute the edits
  editor.executeEdits('ai-diff', edits)

  // Reveal the first changed line
  if (revealLine && edits[0]?.range) {
    editor.revealLineInCenter(edits[0].range.startLineNumber)
  }

  // Add decorations to highlight changes
  if (animate) {
    const decorations = edits.map(edit => ({
      range: edit.range,
      options: {
        isWholeLine: true,
        className: 'diff-applied-line',
        glyphMarginClassName: 'diff-applied-glyph',
        overviewRuler: {
          color: '#22c55e',
          position: 1 // monaco.editor.OverviewRulerLane.Full
        }
      }
    }))

    const decorationIds = editor.deltaDecorations([], decorations)

    // Remove decorations after timeout
    setTimeout(() => {
      editor.deltaDecorations(decorationIds, [])
    }, decorationTimeout)
  }

  return true
}

/**
 * Highlight a specific line range in Monaco
 * @param {Object} editor - Monaco editor instance
 * @param {number} startLine - Start line number
 * @param {number} endLine - End line number
 * @param {string} type - 'add' | 'remove' | 'change'
 */
export function highlightLines(editor, startLine, endLine, type = 'change') {
  const classMap = {
    add: 'diff-highlight-add',
    remove: 'diff-highlight-remove',
    change: 'diff-highlight-change'
  }

  const decoration = {
    range: {
      startLineNumber: startLine,
      startColumn: 1,
      endLineNumber: endLine,
      endColumn: 1
    },
    options: {
      isWholeLine: true,
      className: classMap[type] || classMap.change,
      glyphMarginClassName: `${classMap[type]}-glyph`
    }
  }

  return editor.deltaDecorations([], [decoration])
}

/**
 * Clear all diff decorations
 * @param {Object} editor - Monaco editor instance
 * @param {Array} decorationIds - Array of decoration IDs to remove
 */
export function clearDecorations(editor, decorationIds) {
  if (editor && decorationIds?.length) {
    editor.deltaDecorations(decorationIds, [])
  }
}

/**
 * Show inline diff preview
 * @param {Object} editor - Monaco editor instance
 * @param {number} lineNumber - Line number to show preview at
 * @param {string} newContent - New content to preview
 */
export function showInlinePreview(editor, lineNumber, newContent) {
  const widget = {
    getId: () => `inline-preview-${lineNumber}`,
    getDomNode: () => {
      const node = document.createElement('div')
      node.className = 'monaco-inline-preview'
      node.innerHTML = `
        <div class="inline-preview-content">
          <span class="inline-preview-icon">→</span>
          <code>${escapeHtml(newContent)}</code>
        </div>
      `
      return node
    },
    getPosition: () => ({
      position: { lineNumber, column: 1 },
      preference: [1] // monaco.editor.ContentWidgetPositionPreference.ABOVE
    })
  }

  editor.addContentWidget(widget)

  return () => editor.removeContentWidget(widget)
}

/**
 * Escape HTML for safe display
 */
function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

/**
 * Create Monaco diff editor configuration
 */
export function createDiffEditorConfig() {
  return {
    renderSideBySide: false,
    enableSplitViewResizing: false,
    renderOverviewRuler: false,
    readOnly: true,
    minimap: { enabled: false },
    lineNumbers: 'on',
    glyphMargin: true,
    folding: false,
    lineDecorationsWidth: 0,
    lineNumbersMinChars: 3,
    scrollBeyondLastLine: false
  }
}

/**
 * CSS styles for diff decorations (inject into page)
 */
export const diffDecorationStyles = `
.diff-applied-line {
  background: rgba(34, 197, 94, 0.15) !important;
  border-left: 3px solid #22c55e !important;
}

.diff-applied-glyph {
  background: #22c55e;
  border-radius: 50%;
  margin-left: 3px;
  width: 8px !important;
  height: 8px !important;
}

.diff-highlight-add {
  background: rgba(34, 197, 94, 0.2) !important;
}

.diff-highlight-add-glyph::before {
  content: '+';
  color: #22c55e;
  font-weight: bold;
}

.diff-highlight-remove {
  background: rgba(239, 68, 68, 0.2) !important;
}

.diff-highlight-remove-glyph::before {
  content: '-';
  color: #ef4444;
  font-weight: bold;
}

.diff-highlight-change {
  background: rgba(37, 99, 235, 0.2) !important;
}

.diff-highlight-change-glyph::before {
  content: '~';
  color: #2563eb;
  font-weight: bold;
}

.monaco-inline-preview {
  position: relative;
  padding: 4px 8px;
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.3);
  border-radius: 4px;
  margin-left: 20px;
}

.inline-preview-content {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.inline-preview-icon {
  color: #22c55e;
  font-weight: bold;
}

.inline-preview-content code {
  color: #22c55e;
  font-family: 'SF Mono', monospace;
}
`

/**
 * Inject diff decoration styles into the document
 */
export function injectDiffStyles() {
  if (!document.getElementById('monaco-diff-styles')) {
    const style = document.createElement('style')
    style.id = 'monaco-diff-styles'
    style.textContent = diffDecorationStyles
    document.head.appendChild(style)
  }
}

export default {
  applyDiffToMonaco,
  highlightLines,
  clearDecorations,
  showInlinePreview,
  createDiffEditorConfig,
  injectDiffStyles
}





