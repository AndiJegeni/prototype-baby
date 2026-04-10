import { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react'
import Editor from '@monaco-editor/react'
import { createFileManager } from '../monaco/fileManager'
import { applyDiffToMonaco, injectDiffStyles } from '../monaco/diffApplier'
import { applyDiff } from '../ai/diffGenerator'
import './CodeEditor.css'
import folderIcon from '../icons/folder.svg'
import searchIcon from '../icons/search-lg.svg'

const DEBOUNCE_DELAY = 400

const codeEditorPropsAreEqual = (prevProps, nextProps) => {
  return (
    prevProps.shape?.id === nextProps.shape?.id &&
    prevProps.shape?.props?.html === nextProps.shape?.props?.html &&
    prevProps.shape?.props?.files === nextProps.shape?.props?.files &&
    prevProps.width === nextProps.width &&
    prevProps.editor === nextProps.editor &&
    prevProps.files === nextProps.files &&
    prevProps.pendingDiffs === nextProps.pendingDiffs
  )
}

export const CodeEditor = memo(function CodeEditor({
  shape,
  editor,
  onClose,
  width = 50,
  onWidthChange,
  files = [],
  onFilesChange,
  pendingDiffs = [],
  onAcceptDiff,
  onRejectDiff,
}) {
  const isMultiFileMode = files.length > 0

  const [fileManager] = useState(() => createFileManager())
  const [activeFile, setActiveFile] = useState(null)
  const [openTabs, setOpenTabs] = useState([])
  const [showSidebar, setShowSidebar] = useState(true)
  const [showMinimap, setShowMinimap] = useState(false)
  const [showBreadcrumbs, setShowBreadcrumbs] = useState(true)

  const panelRef = useRef(null)
  const isResizing = useRef(false)
  const monacoRef = useRef(null)
  const editorInstanceRef = useRef(null)
  const debounceTimerRef = useRef(null)
  const pendingUpdateRef = useRef(false)
  const externalUpdateRef = useRef(false)
  const initializedShapeIdRef = useRef(null)

  // --- Resize handle ---
  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    isResizing.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const handleMouseMove = (e) => {
      if (!isResizing.current) return
      const newWidth = (e.clientX / window.innerWidth) * 100
      const clampedWidth = Math.max(20, Math.min(70, newWidth))
      onWidthChange?.(clampedWidth)
    }

    const handleMouseUp = () => {
      isResizing.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [onWidthChange])

  // --- Initialize files ---
  useEffect(() => {
    // Only re-initialize when the shape changes, not on every files reference change
    if (initializedShapeIdRef.current === shape?.id && !isMultiFileMode) return
    if (isMultiFileMode && initializedShapeIdRef.current === shape?.id) {
      // For multi-file, check if files actually changed
      const currentPaths = fileManager.getAllFiles().map(f => f.path).sort().join(',')
      const newPaths = files.map(f => f.path).sort().join(',')
      if (currentPaths === newPaths) return
    }

    initializedShapeIdRef.current = shape?.id
    fileManager.clearAll()

    if (isMultiFileMode) {
      fileManager.addFiles(files)
      const firstFile = fileManager.getAllFiles()[0]
      if (firstFile) {
        setActiveFile(firstFile)
        setOpenTabs([firstFile.path])
      }
    } else if (shape?.props.html) {
      const { html, css } = extractHtmlAndCss(shape.props.html)
      fileManager.addFile('index.html', formatHTML(html))
      if (css) {
        fileManager.addFile('styles.css', formatCSS(css))
      }
      const allFiles = fileManager.getAllFiles()
      const firstFile = allFiles[0]
      setActiveFile(firstFile)
      setOpenTabs(allFiles.map(f => f.path))
    }

    injectDiffStyles()
  }, [shape?.id, isMultiFileMode]) // eslint-disable-line react-hooks/exhaustive-deps

  // --- Sync external HTML changes (for HTML mode only) ---
  useEffect(() => {
    if (isMultiFileMode || !shape?.props.html || externalUpdateRef.current) return

    const { html, css } = extractHtmlAndCss(shape.props.html)
    const formattedHtml = formatHTML(html)
    const formattedCss = formatCSS(css)
    const currentHtml = fileManager.getFile('index.html')?.content
    const currentCss = fileManager.getFile('styles.css')?.content

    if (formattedHtml !== currentHtml || formattedCss !== currentCss) {
      externalUpdateRef.current = true
      fileManager.updateContent('index.html', formattedHtml)
      if (fileManager.getFile('styles.css')) {
        fileManager.updateContent('styles.css', formattedCss)
      }
      externalUpdateRef.current = false
    }
  }, [shape?.props.html]) // eslint-disable-line react-hooks/exhaustive-deps

  // --- File change listener ---
  useEffect(() => {
    const unsubscribe = fileManager.addListener((event, data) => {
      if (event === 'active-file-changed') {
        setActiveFile(data.file)
      }
      if (event === 'content-changed') {
        if (externalUpdateRef.current) return

        if (isMultiFileMode) {
          onFilesChange?.(fileManager.getAllFiles())
        } else if (shape && editor) {
          // HTML mode: debounced shape update
          pendingUpdateRef.current = true
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)

          debounceTimerRef.current = setTimeout(() => {
            if (!pendingUpdateRef.current) return
            const currentShape = editor.getShape(shape.id)
            if (!currentShape) return

            const htmlFile = fileManager.getFile('index.html')
            const cssFile = fileManager.getFile('styles.css')
            const combinedHtml = combineHtmlAndCss(
              htmlFile?.content || '',
              cssFile?.content || ''
            )

            externalUpdateRef.current = true
            editor.updateShape({
              id: currentShape.id,
              type: currentShape.type,
              props: { ...currentShape.props, html: combinedHtml }
            })
            externalUpdateRef.current = false
            pendingUpdateRef.current = false
          }, DEBOUNCE_DELAY)
        }
      }
    })

    return () => {
      unsubscribe()
      // Flush pending HTML-mode changes on unmount
      if (pendingUpdateRef.current && !isMultiFileMode && shape && editor) {
        const currentShape = editor.getShape(shape.id)
        if (currentShape) {
          const htmlFile = fileManager.getFile('index.html')
          const cssFile = fileManager.getFile('styles.css')
          const combinedHtml = combineHtmlAndCss(
            htmlFile?.content || '',
            cssFile?.content || ''
          )
          editor.updateShape({
            id: currentShape.id,
            type: currentShape.type,
            props: { ...currentShape.props, html: combinedHtml }
          })
        }
      }
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [fileManager, isMultiFileMode, onFilesChange, shape, editor])

  // --- File selection ---
  const handleFileSelect = useCallback((path) => {
    if (!openTabs.includes(path)) {
      setOpenTabs(prev => [...prev, path])
    }
    fileManager.setActiveFile(path)
  }, [fileManager, openTabs])

  // --- Tab close ---
  const handleTabClose = useCallback((path, e) => {
    e.stopPropagation()
    if (isMultiFileMode) {
      const newTabs = openTabs.filter(p => p !== path)
      setOpenTabs(newTabs)
      if (activeFile?.path === path && newTabs.length > 0) {
        fileManager.setActiveFile(newTabs[newTabs.length - 1])
      }
    } else {
      onClose?.()
    }
  }, [isMultiFileMode, openTabs, activeFile, fileManager, onClose])

  // --- Code change ---
  const handleCodeChange = useCallback((value) => {
    if (activeFile) {
      fileManager.updateContent(activeFile.path, value || '')
    }
  }, [activeFile, fileManager])

  // --- Monaco theme & mount ---
  const handleEditorWillMount = (monaco) => {
    monacoRef.current = monaco
    monaco.editor.defineTheme('tldraw-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6A9955', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'C586C0' },
        { token: 'string', foreground: 'CE9178' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'tag', foreground: '569CD6' },
        { token: 'attribute.name', foreground: '9CDCFE' },
      ],
      colors: {
        'editor.background': '#131313',
        'editor.foreground': '#d4d4d4',
        'editorLineNumber.foreground': '#858585',
        'editorLineNumber.activeForeground': '#c6c6c6',
        'editor.lineHighlightBackground': '#2a2d2e',
        'editorCursor.foreground': '#aeafad',
        'editor.selectionBackground': '#264f78',
        'editor.inactiveSelectionBackground': '#3a3d41',
        'editorWhitespace.foreground': '#404040',
        'editorIndentGuide.background': '#404040',
        'editorIndentGuide.activeBackground': '#707070',
        'editorGutter.background': '#131313',
        'scrollbarSlider.background': '#79797966',
        'scrollbarSlider.hoverBackground': '#646464b3',
        'scrollbarSlider.activeBackground': '#bfbfbf66',
      }
    })
  }

  const handleEditorDidMount = (editorInstance, monaco) => {
    editorInstanceRef.current = editorInstance
    monacoRef.current = monaco

    // Wait for container to have real dimensions
    const container = editorInstance.getDomNode()?.parentElement
    if (container) {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (entry && entry.contentRect.height > 0 && entry.contentRect.width > 0) {
          editorInstance.layout()
          observer.disconnect()
        }
      })
      observer.observe(container)
      setTimeout(() => observer.disconnect(), 500)
    }

    // Keyboard shortcuts
    editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      // Auto-save is already happening via onChange
    })
    editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyM, () => {
      setShowMinimap(prev => !prev)
    })
    editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF, () => {
      editorInstance.getAction('editor.action.formatDocument')?.run()
    })
  }

  // --- Manual layout on width/sidebar/minimap changes ---
  useEffect(() => {
    if (editorInstanceRef.current) {
      requestAnimationFrame(() => editorInstanceRef.current?.layout())
    }
  }, [width, showSidebar, showMinimap])

  // --- Manual layout on window resize ---
  useEffect(() => {
    let resizeTimeout
    const handleResize = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(() => editorInstanceRef.current?.layout(), 100)
    }
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      clearTimeout(resizeTimeout)
    }
  }, [])

  // --- Format action ---
  const handleFormat = useCallback(() => {
    if (!activeFile || !editorInstanceRef.current) return
    if (activeFile.language === 'html') {
      const formatted = formatHTML(activeFile.content)
      fileManager.updateContent(activeFile.path, formatted)
      editorInstanceRef.current.setValue(formatted)
    } else if (activeFile.language === 'css') {
      const formatted = formatCSS(activeFile.content)
      fileManager.updateContent(activeFile.path, formatted)
      editorInstanceRef.current.setValue(formatted)
    } else {
      editorInstanceRef.current.getAction('editor.action.formatDocument')?.run()
    }
  }, [activeFile, fileManager])

  // --- Accept diff ---
  const handleAcceptDiff = useCallback((diff) => {
    if (editorInstanceRef.current && diff.generatedDiff) {
      const edits = diffToMonacoEdits(diff.generatedDiff)
      applyDiffToMonaco(editorInstanceRef.current, edits)
      if (activeFile) {
        const newContent = applyDiff(activeFile.content, diff.generatedDiff)
        fileManager.updateContent(activeFile.path, newContent)
      }
    }
    onAcceptDiff?.(diff)
  }, [activeFile, fileManager, onAcceptDiff])

  // --- Prevent tldraw from capturing keys in Monaco ---
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInMonaco = e.target.closest('.monaco-editor') ||
                         e.target.closest('.monaco-scrollable-element') ||
                         e.target.closest('.monaco-mouse-cursor-text')
      if (isInMonaco) {
        e.stopPropagation()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [])

  // --- Expanded folders state (empty = all closed) ---
  const [expandedFolders, setExpandedFolders] = useState(new Set())

  const toggleFolder = useCallback((folderPath) => {
    setExpandedFolders(prev => {
      const next = new Set(prev)
      if (next.has(folderPath)) next.delete(folderPath)
      else next.add(folderPath)
      return next
    })
  }, [])

  // --- Derived values ---
  const currentCode = activeFile?.content ?? ''
  const currentLanguage = activeFile?.language ?? 'html'
  const allFiles = fileManager.getAllFiles()
  const hasDirtyFiles = fileManager.hasDirtyFiles()
  const fileTree = buildFileTree(allFiles)

  return (
    <div className="code-editor-panel" ref={panelRef} style={{ width: `${width}vw` }}>
      <div className="code-editor-resize-handle" onMouseDown={handleMouseDown} />

      {/* Activity Bar */}
      <div className="code-editor-activity-bar">
        <button
          className={`activity-bar-btn ${showSidebar ? 'active' : ''}`}
          onClick={() => setShowSidebar(!showSidebar)}
          title="Explorer (Ctrl+Shift+E)"
        >
          <img src={folderIcon} alt="Folder" width="16" height="16" />
        </button>
        <button className="activity-bar-btn" title="Search (Ctrl+Shift+F)" onClick={() => {
          editorInstanceRef.current?.getAction('actions.find')?.run()
        }}>
          <img src={searchIcon} alt="Search" width="16" height="16" />
        </button>
      </div>

      {/* Main content area */}
      <div className="code-editor-main-content">
        {/* File Sidebar */}
        {showSidebar && (
          <div className="code-editor-sidebar">
            <div className="sidebar-header">
              <span className="sidebar-title">EXPLORER</span>
            </div>
            <div className="sidebar-content">
              <div className="file-tree">
                <div className="file-tree-section">
                  <div className="file-tree-section-header">
                    <img src={folderIcon} alt="Folder" width="16" height="16" />
                    <span>Project</span>
                  </div>
                  <div className="file-tree-items">
                    <FileTreeNode
                      node={fileTree}
                      depth={0}
                      activeFilePath={activeFile?.path}
                      expandedFolders={expandedFolders}
                      onToggleFolder={toggleFolder}
                      onFileSelect={handleFileSelect}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Editor Area */}
        <div className="code-editor-content">
          {/* Tab Bar */}
          <div className="code-editor-tabs">
            <div className="tab-bar-left">
              {openTabs.map(path => {
                const file = fileManager.getFile(path)
                if (!file) return null
                return (
                  <button
                    key={path}
                    className={`tab ${activeFile?.path === path ? 'active' : ''}`}
                    onClick={() => handleFileSelect(path)}
                  >
                    {getFileIcon(file.name)}
                    <span className="tab-name">{file.name}</span>
                    {file.isDirty && <span className="tab-dirty">●</span>}
                    <button className="tab-close" onClick={(e) => handleTabClose(path, e)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12"/>
                      </svg>
                    </button>
                  </button>
                )
              })}
            </div>
            <div className="tab-bar-right">
              <button className="tab-action" onClick={() => setShowMinimap(!showMinimap)} title={showMinimap ? "Hide Minimap" : "Show Minimap"}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="18"/>
                  <rect x="14" y="3" width="7" height="5"/>
                  <rect x="14" y="11" width="7" height="5"/>
                  <rect x="14" y="19" width="7" height="2"/>
                </svg>
              </button>
              <button className="tab-action" onClick={handleFormat} title="Format Document (Ctrl+Shift+F)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2 10C2 10 4.00498 7.26822 5.63384 5.63824C7.26269 4.00827 9.5136 3 12 3C16.9706 3 21 7.02944 21 12C21 16.9706 16.9706 21 12 21C7.89691 21 4.43511 18.2543 3.35177 14.5M2 10V4M2 10H8"/>
                </svg>
              </button>
              <button className="tab-action" onClick={onClose} title="Close Panel (Esc)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Breadcrumb */}
          {showBreadcrumbs && activeFile && (
            <div className="code-editor-breadcrumb">
              <img src={folderIcon} alt="Folder" width="14" height="14" />
              <span className="breadcrumb-item">Project</span>
              <span className="breadcrumb-sep">›</span>
              <span className="breadcrumb-item breadcrumb-active">
                {activeFile.name}
              </span>
            </div>
          )}

          {/* Monaco Editor */}
          <div className="code-editor-body">
            {activeFile ? (
              <Editor
                height="100%"
                language={currentLanguage}
                value={currentCode}
                onChange={handleCodeChange}
                theme="tldraw-dark"
                beforeMount={handleEditorWillMount}
                onMount={handleEditorDidMount}
                options={{
                  minimap: { enabled: showMinimap },
                  fontSize: 14,
                  lineNumbers: 'on',
                  roundedSelection: true,
                  scrollBeyondLastLine: false,
                  automaticLayout: false,
                  tabSize: 2,
                  wordWrap: 'on',
                  formatOnPaste: false,
                  formatOnType: false,
                  fontFamily: "'Cascadia Code', 'Fira Code', 'SF Mono', 'Menlo', 'Monaco', 'Courier New', monospace",
                  fontLigatures: false,
                  cursorBlinking: 'blink',
                  cursorSmoothCaretAnimation: 'off',
                  smoothScrolling: false,
                  overviewRulerBorder: false,
                  hideCursorInOverviewRuler: true,
                  renderLineHighlight: 'line',
                  renderWhitespace: 'none',
                  guides: { bracketPairs: false, indentation: true },
                  bracketPairColorization: { enabled: false },
                  stickyScroll: { enabled: false },
                  scrollbar: {
                    useShadows: false,
                    verticalScrollbarSize: 10,
                    horizontalScrollbarSize: 10,
                    vertical: 'auto',
                    horizontal: 'auto',
                  },
                  suggestOnTriggerCharacters: false,
                  quickSuggestions: false,
                  parameterHints: { enabled: false },
                  suggest: { enabled: false },
                  wordBasedSuggestions: 'off',
                  acceptSuggestionOnCommitCharacter: false,
                  acceptSuggestionOnEnter: 'off',
                  snippetSuggestions: 'none',
                  hover: { enabled: false },
                  autoClosingBrackets: 'never',
                  autoClosingQuotes: 'never',
                  autoIndent: 'none',
                  folding: true,
                  foldingStrategy: 'indentation',
                  showFoldingControls: 'mouseover',
                  matchBrackets: 'never',
                  find: {
                    seedSearchStringFromSelection: 'selection',
                    autoFindInSelection: 'never',
                    addExtraSpaceOnTop: true,
                  },
                  padding: { top: 16, bottom: 16 },
                }}
              />
            ) : (
              <div className="code-editor-empty">
                <p>No file selected</p>
              </div>
            )}
          </div>

          {/* Pending diffs */}
          {pendingDiffs.length > 0 && (
            <div className="code-editor-diffs">
              <div className="diffs-header">
                <span>Pending Changes ({pendingDiffs.length})</span>
              </div>
              <div className="diffs-list">
                {pendingDiffs.map((diff, i) => (
                  <div key={i} className="diff-item">
                    <span className="diff-property">{diff.property}</span>
                    <span className="diff-value">{diff.newValue}</span>
                    <div className="diff-actions">
                      <button onClick={() => handleAcceptDiff(diff)} className="diff-accept">Accept</button>
                      <button onClick={() => onRejectDiff?.(diff)} className="diff-reject">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Status Bar */}
          <div className="code-editor-status-bar">
            <div className="status-bar-left">
              <span className="status-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="16 18 22 12 16 6"/>
                  <polyline points="8 6 2 12 8 18"/>
                </svg>
                {(activeFile?.language || 'plaintext').toUpperCase()}
              </span>
              <span className="status-item">UTF-8</span>
              <span className="status-item">LF</span>
            </div>
            <div className="status-bar-right">
              <span className="status-item status-item-clickable" onClick={() => setShowMinimap(!showMinimap)}>
                Minimap: {showMinimap ? 'On' : 'Off'}
              </span>
              <span className="status-item">Spaces: 2</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}, codeEditorPropsAreEqual)

// --- File icon helper ---
function getFileIcon(filename) {
  const ext = filename.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'html':
    case 'htm':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e34c26" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <polyline points="10 9 9 9 8 9"/>
        </svg>
      )
    case 'css':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#264de4" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <path d="M9 15h6M9 18h6"/>
        </svg>
      )
    case 'js':
    case 'jsx':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f7df1e" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <path d="M12 8v8c0 1-1 2-2 2M15 8c2 0 3 1 3 2.5s-1.5 2.5-3 2.5c2 0 3 1 3 2.5S17 18 15 18"/>
        </svg>
      )
    case 'ts':
    case 'tsx':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3178c6" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <path d="M9 8h6M12 8v10M16 8v4c0 1.5 1 2 2 2"/>
        </svg>
      )
    case 'json':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f5a623" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
      )
    case 'md':
    case 'mdx':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
      )
    case 'svg':
    case 'xml':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
      )
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
      )
  }
}

// --- HTML/CSS extraction & combination ---
function extractHtmlAndCss(fullHtml) {
  const styleMatch = fullHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/i)
  const css = styleMatch ? styleMatch[1].trim() : ''
  const html = fullHtml.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').trim()
  return { html, css }
}

function combineHtmlAndCss(html, css) {
  html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
  if (!css || css.trim() === '') return html

  const styleTag = `<style>${css}</style>`
  if (html.includes('<head>')) {
    if (html.includes('</head>')) {
      html = html.replace('</head>', styleTag + '\n</head>')
    } else {
      html = html.replace('<head>', '<head>\n' + styleTag)
    }
  } else if (html.includes('<html>')) {
    html = html.replace('<html>', '<html>\n<head>\n' + styleTag + '\n</head>')
  } else {
    html = styleTag + '\n' + html
  }
  return html
}

// --- Formatters ---
function formatCSS(css) {
  if (!css) return ''
  let formatted = css.replace(/\s+/g, ' ').trim()
  const tab = '  '
  formatted = formatted.replace(/\{/g, ' {\n' + tab)
  formatted = formatted.replace(/\}/g, '\n}\n\n')
  formatted = formatted.replace(/;/g, ';\n' + tab)
  formatted = formatted.replace(/\n\s*\n\s*\n/g, '\n\n')
  formatted = formatted.replace(/\{\s+/g, '{\n' + tab)
  formatted = formatted.replace(/\s+\}/g, '\n}')
  return formatted.trim()
}

function formatHTML(html) {
  const tab = '  '
  let result = ''
  let indent = 0
  html = html.replace(/\s+/g, ' ').trim()
  const selfClosing = ['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'command', 'embed', 'keygen', 'param', 'source', 'track', 'wbr']

  let i = 0
  while (i < html.length) {
    if (html[i] === '<') {
      const tagEnd = html.indexOf('>', i)
      if (tagEnd === -1) break
      const tag = html.substring(i, tagEnd + 1)
      const isClosingTag = tag[1] === '/'
      const isSelfClosing = tag.endsWith('/>') || selfClosing.some(t => tag.includes(`<${t}`))
      if (isClosingTag) {
        indent = Math.max(0, indent - 1)
        result += '\n' + tab.repeat(indent) + tag
      } else {
        result += '\n' + tab.repeat(indent) + tag
        if (!isSelfClosing) indent++
      }
      i = tagEnd + 1
    } else {
      const nextTag = html.indexOf('<', i)
      const text = html.substring(i, nextTag === -1 ? html.length : nextTag).trim()
      if (text) result += '\n' + tab.repeat(indent) + text
      i = nextTag === -1 ? html.length : nextTag
    }
  }
  return result.trim()
}

// --- Diff helper ---
function diffToMonacoEdits(diff) {
  const lines = diff.split('\n')
  const edits = []
  let lineNum = 1

  for (const line of lines) {
    if (line.startsWith('@@')) {
      const match = line.match(/@@ -\d+,?\d* \+(\d+),?\d* @@/)
      if (match) lineNum = parseInt(match[1])
    } else if (line.startsWith('+') && !line.startsWith('+++')) {
      edits.push({
        range: { startLineNumber: lineNum, startColumn: 1, endLineNumber: lineNum, endColumn: 1 },
        text: line.slice(1) + '\n'
      })
      lineNum++
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      edits.push({
        range: { startLineNumber: lineNum, startColumn: 1, endLineNumber: lineNum + 1, endColumn: 1 },
        text: ''
      })
    } else if (!line.startsWith('---') && !line.startsWith('+++') && !line.startsWith('diff')) {
      lineNum++
    }
  }
  return edits
}

// --- File tree builder ---
function buildFileTree(files) {
  const root = { children: {}, files: [] }

  for (const file of files) {
    const path = file.path.startsWith('/') ? file.path.slice(1) : file.path
    const parts = path.split('/')

    if (parts.length === 1) {
      root.files.push(file)
    } else {
      let current = root
      for (let i = 0; i < parts.length - 1; i++) {
        const dir = parts[i]
        if (!current.children[dir]) {
          current.children[dir] = { children: {}, files: [] }
        }
        current = current.children[dir]
      }
      current.files.push(file)
    }
  }

  return root
}

// --- Recursive file tree renderer ---
function FileTreeNode({ node, depth, activeFilePath, expandedFolders, onToggleFolder, onFileSelect, parentPath = '' }) {
  // Sort: folders first (alphabetical), then files (alphabetical)
  const folderNames = Object.keys(node.children).sort()
  const sortedFiles = [...node.files].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <>
      {folderNames.map(name => {
        const folderPath = parentPath ? `${parentPath}/${name}` : name
        const isExpanded = expandedFolders.has(folderPath)
        const child = node.children[name]

        return (
          <div key={folderPath}>
            <button
              className="file-tree-item file-tree-folder"
              style={{ paddingLeft: `${20 + depth * 12}px` }}
              onClick={() => onToggleFolder(folderPath)}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" style={{
                transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)',
                transition: 'transform 0.15s ease',
                flexShrink: 0,
                opacity: 0.5,
              }}>
                <path d="M2 1L8 5L2 9z"/>
              </svg>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#dcb67a" strokeWidth="2" style={{ flexShrink: 0 }}>
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
              <span>{name}</span>
            </button>
            {isExpanded && (
              <FileTreeNode
                node={child}
                depth={depth + 1}
                activeFilePath={activeFilePath}
                expandedFolders={expandedFolders}
                onToggleFolder={onToggleFolder}
                onFileSelect={onFileSelect}
                parentPath={folderPath}
              />
            )}
          </div>
        )
      })}
      {sortedFiles.map(file => (
        <button
          key={file.path}
          className={`file-tree-item ${activeFilePath === file.path ? 'active' : ''}`}
          style={{ paddingLeft: `${20 + depth * 12}px` }}
          onClick={() => onFileSelect(file.path)}
        >
          {getFileIcon(file.name)}
          <span>{file.name}</span>
          {file.isDirty && <span className="file-dirty">●</span>}
        </button>
      ))}
    </>
  )
}

export default CodeEditor
