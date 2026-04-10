/**
 * Monaco File Manager
 * Manages multiple files, tabs, and provides utilities for the Monaco editor
 */

/**
 * File structure for Monaco
 * @typedef {Object} FileEntry
 * @property {string} path - File path
 * @property {string} name - File name
 * @property {string} content - File content
 * @property {string} language - Monaco language ID
 * @property {boolean} isDirty - Has unsaved changes
 * @property {string} originalContent - Content before changes
 */

/**
 * Create a new file manager instance
 */
export function createFileManager() {
  const files = new Map()
  let activeFilePath = null
  const listeners = new Set()

  /**
   * Detect language from file extension
   */
  function detectLanguage(filename) {
    const ext = filename.split('.').pop()?.toLowerCase()
    const languageMap = {
      'html': 'html',
      'htm': 'html',
      'css': 'css',
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'json': 'json',
      'md': 'markdown',
      'svg': 'xml',
      'xml': 'xml'
    }
    return languageMap[ext] || 'plaintext'
  }

  /**
   * Notify listeners of changes
   */
  function notify(event, data) {
    listeners.forEach(listener => listener(event, data))
  }

  return {
    /**
     * Add a file to the manager
     */
    addFile(path, content, options = {}) {
      const name = path.split('/').pop()
      files.set(path, {
        path,
        name,
        content,
        originalContent: content,
        language: options.language || detectLanguage(name),
        isDirty: false
      })
      notify('file-added', { path })
      
      // Set as active if first file
      if (!activeFilePath) {
        this.setActiveFile(path)
      }
    },

    /**
     * Add multiple files
     */
    addFiles(fileList) {
      for (const file of fileList) {
        this.addFile(file.path, file.content, { language: file.language })
      }
    },

    /**
     * Get a file by path
     */
    getFile(path) {
      return files.get(path)
    },

    /**
     * Get all files
     */
    getAllFiles() {
      return Array.from(files.values())
    },

    /**
     * Update file content
     */
    updateContent(path, content) {
      const file = files.get(path)
      if (file) {
        file.content = content
        file.isDirty = content !== file.originalContent
        notify('content-changed', { path, isDirty: file.isDirty })
      }
    },

    /**
     * Save file (mark as not dirty)
     */
    saveFile(path) {
      const file = files.get(path)
      if (file) {
        file.originalContent = file.content
        file.isDirty = false
        notify('file-saved', { path })
      }
    },

    /**
     * Save all files
     */
    saveAllFiles() {
      files.forEach((file, path) => {
        if (file.isDirty) {
          this.saveFile(path)
        }
      })
    },

    /**
     * Revert file to original content
     */
    revertFile(path) {
      const file = files.get(path)
      if (file) {
        file.content = file.originalContent
        file.isDirty = false
        notify('file-reverted', { path, content: file.content })
      }
    },

    /**
     * Remove a file
     */
    removeFile(path) {
      files.delete(path)
      if (activeFilePath === path) {
        activeFilePath = files.keys().next().value || null
      }
      notify('file-removed', { path })
    },

    /**
     * Clear all files
     */
    clearAll() {
      files.clear()
      activeFilePath = null
      notify('files-cleared', {})
    },

    /**
     * Set active file
     */
    setActiveFile(path) {
      if (files.has(path)) {
        activeFilePath = path
        notify('active-file-changed', { path, file: files.get(path) })
      }
    },

    /**
     * Get active file
     */
    getActiveFile() {
      return activeFilePath ? files.get(activeFilePath) : null
    },

    /**
     * Get active file path
     */
    getActiveFilePath() {
      return activeFilePath
    },

    /**
     * Check if any files are dirty
     */
    hasDirtyFiles() {
      for (const file of files.values()) {
        if (file.isDirty) return true
      }
      return false
    },

    /**
     * Get dirty files
     */
    getDirtyFiles() {
      return Array.from(files.values()).filter(f => f.isDirty)
    },

    /**
     * Add event listener
     */
    addListener(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    /**
     * Get files grouped by type
     */
    getFilesByType() {
      const grouped = {
        html: [],
        css: [],
        js: [],
        other: []
      }
      
      files.forEach((file) => {
        switch (file.language) {
          case 'html':
            grouped.html.push(file)
            break
          case 'css':
            grouped.css.push(file)
            break
          case 'javascript':
          case 'typescript':
            grouped.js.push(file)
            break
          default:
            grouped.other.push(file)
        }
      })
      
      return grouped
    },

    /**
     * Apply a diff to a file
     */
    applyDiff(path, diff, applyFn) {
      const file = files.get(path)
      if (file) {
        const newContent = applyFn(file.content, diff)
        this.updateContent(path, newContent)
        return newContent
      }
      return null
    },

    /**
     * Find file containing text
     */
    findInFiles(searchText) {
      const results = []
      files.forEach((file, path) => {
        const lines = file.content.split('\n')
        lines.forEach((line, index) => {
          if (line.includes(searchText)) {
            results.push({
              path,
              line: index + 1,
              content: line,
              file
            })
          }
        })
      })
      return results
    },

    /**
     * Get combined HTML content (for preview)
     */
    getCombinedHtml() {
      const htmlFiles = this.getFilesByType().html
      const cssFiles = this.getFilesByType().css
      const jsFiles = this.getFilesByType().js
      
      // Find main HTML file
      let mainHtml = htmlFiles.find(f => f.name === 'index.html')?.content ||
                     htmlFiles[0]?.content ||
                     '<!DOCTYPE html><html><head></head><body></body></html>'
      
      // Inject CSS
      const cssContent = cssFiles.map(f => f.content).join('\n')
      if (cssContent && !mainHtml.includes('<style>')) {
        const styleTag = `<style>\n${cssContent}\n</style>`
        if (mainHtml.includes('</head>')) {
          mainHtml = mainHtml.replace('</head>', `${styleTag}\n</head>`)
        } else {
          mainHtml = styleTag + mainHtml
        }
      }
      
      // Inject JS
      const jsContent = jsFiles.map(f => f.content).join('\n')
      if (jsContent) {
        const scriptTag = `<script>\n${jsContent}\n</script>`
        if (mainHtml.includes('</body>')) {
          mainHtml = mainHtml.replace('</body>', `${scriptTag}\n</body>`)
        } else {
          mainHtml += scriptTag
        }
      }
      
      return mainHtml
    }
  }
}

export default { createFileManager }





