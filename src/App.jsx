import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
  Tldraw,
  DefaultToolbar,
  TldrawUiMenuItem,
  useTools,
  useIsToolSelected,
  useEditor,
  DefaultColorStyle,
  DefaultContextMenu,
  TldrawUiMenuGroup,
  DefaultContextMenuContent,
  useValue,
  DefaultQuickActions,
  DefaultActionsMenu,
  createShapeId,
} from 'tldraw'
import 'tldraw/tldraw.css'
import { getSnapshot, loadSnapshot } from '@tldraw/editor'
import { ShapeTool } from './components/ShapeTool'
import { HtmlShapeUtil } from './shapes/HtmlShape'
import { CodeEditor } from './components/CodeEditor'
import { FigmaStylePanel } from './components/FigmaStylePanel'
import { ShapeSizeIndicator } from './components/ShapeSizeIndicator'
import { useAuth } from './contexts/AuthContext'
import { CustomFrameUtil } from './components/CustomFrame/CustomFrameUtil'
import { CustomFrameTool } from './tools/CustomFrameTool'
// Custom shape utilities
import { CustomRectangleUtil, CustomCircleUtil, CustomTriangleUtil, CustomPolygonUtil, CustomTextUtil } from './shapes'
// Custom shape tools
import { CustomRectangleTool, CustomCircleTool, CustomTriangleTool, CustomPolygonTool, CustomTextTool } from './tools'
import { SelectionOverlay } from './components/SelectionOverlay'
import { iframeMessaging } from './iframe/runtimeTracker'
import { TopBar } from './components/TopBar'

// Static objects - defined outside component to prevent recreation
const customAssetUrls = {
  icons: {
    'custom-cursor': '/icons/cursor.svg',
    'custom-hand': '/icons/hand.svg',
    'custom-type': '/icons/type.svg',
    'custom-chat': '/icons/chat.svg',
    'custom-draw': '/icons/pencil-01.svg',
    'custom-circle': '/icons/circle.svg',
    'custom-frame': '/icons/frame.svg',
    'custom-rectangle': '/icons/square.svg',
    'custom-triangle': '/icons/triangle.svg',
    'custom-hexagon': '/icons/hexagon-01.svg',
    'custom-settings': '/icons/settings-01.svg',
  }
}

const GITHUB_DESKTOP_SIZE = { w: 1200, h: 800 }
const GITHUB_MOBILE_SIZE = { w: 390, h: 844 }
const GITHUB_PREVIEW_GAP = 80

function cloneFilesMap(files = {}) {
  return JSON.parse(JSON.stringify(files))
}

// Settings button component for menu bar
function SettingsButton() {
  const handleOpenSettings = () => {
    window.dispatchEvent(new CustomEvent('open-settings'))
  }

  return (
    <button
      className="tlui-button tlui-button__icon"
      onClick={handleOpenSettings}
      title="Settings"
      data-testid="settings-button"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M18.7273 14.7273C18.6063 15.0015 18.5702 15.3056 18.6236 15.6005C18.6771 15.8954 18.8177 16.1676 19.0273 16.3818L19.0818 16.4364C19.2509 16.6052 19.385 16.8057 19.4765 17.0265C19.568 17.2472 19.6151 17.4838 19.6151 17.7227C19.6151 17.9617 19.568 18.1983 19.4765 18.419C19.385 18.6397 19.2509 18.8402 19.0818 19.0091C18.913 19.1781 18.7124 19.3122 18.4917 19.4037C18.271 19.4952 18.0344 19.5423 17.7955 19.5423C17.5565 19.5423 17.3199 19.4952 17.0992 19.4037C16.8785 19.3122 16.678 19.1781 16.5091 19.0091L16.4545 18.9545C16.2403 18.745 15.9682 18.6044 15.6733 18.5509C15.3784 18.4974 15.0742 18.5335 14.8 18.6545C14.5311 18.7698 14.3018 18.9611 14.1403 19.205C13.9788 19.4489 13.8921 19.7347 13.8909 20.0273V20.1818C13.8909 20.664 13.6994 21.1265 13.3584 21.4675C13.0174 21.8084 12.5549 22 12.0727 22C11.5905 22 11.1281 21.8084 10.7871 21.4675C10.4461 21.1265 10.2545 20.664 10.2545 20.1818V20.1C10.2475 19.7991 10.1501 19.5073 9.97501 19.2625C9.79991 19.0176 9.55521 18.8312 9.27273 18.7273C8.99853 18.6063 8.69437 18.5702 8.39947 18.6236C8.10456 18.6771 7.83244 18.8177 7.61818 19.0273L7.56364 19.0818C7.39478 19.2509 7.19425 19.385 6.97353 19.4765C6.7528 19.568 6.51621 19.6151 6.27727 19.6151C6.03834 19.6151 5.80174 19.568 5.58102 19.4765C5.36029 19.385 5.15977 19.2509 4.99091 19.0818C4.82186 18.913 4.68775 18.7124 4.59626 18.4917C4.50476 18.271 4.45766 18.0344 4.45766 17.7955C4.45766 17.5565 4.50476 17.3199 4.59626 17.0992C4.68775 16.8785 4.82186 16.678 4.99091 16.5091L5.04545 16.4545C5.25503 16.2403 5.39562 15.9682 5.4491 15.6733C5.50257 15.3784 5.46647 15.0742 5.34545 14.8C5.23022 14.5311 5.03887 14.3018 4.79497 14.1403C4.55107 13.9788 4.26526 13.8921 3.97273 13.8909H3.81818C3.33597 13.8909 2.87351 13.6994 2.53253 13.3584C2.19156 13.0174 2 12.5549 2 12.0727C2 11.5905 2.19156 11.1281 2.53253 10.7871C2.87351 10.4461 3.33597 10.2545 3.81818 10.2545H3.9C4.2009 10.2475 4.49273 10.1501 4.73754 9.97501C4.98236 9.79991 5.16883 9.55521 5.27273 9.27273C5.39374 8.99853 5.42984 8.69437 5.37637 8.39947C5.3229 8.10456 5.18231 7.83244 4.97273 7.61818L4.91818 7.56364C4.74913 7.39478 4.61503 7.19425 4.52353 6.97353C4.43203 6.7528 4.38493 6.51621 4.38493 6.27727C4.38493 6.03834 4.43203 5.80174 4.52353 5.58102C4.61503 5.36029 4.74913 5.15977 4.91818 4.99091C5.08704 4.82186 5.28757 4.68775 5.50829 4.59626C5.72901 4.50476 5.96561 4.45766 6.20455 4.45766C6.44348 4.45766 6.68008 4.50476 6.9008 4.59626C7.12152 4.68775 7.32205 4.82186 7.49091 4.99091L7.54545 5.04545C7.75971 5.25503 8.03183 5.39562 8.32674 5.4491C8.62164 5.50257 8.9258 5.46647 9.2 5.34545H9.27273C9.54161 5.23022 9.77093 5.03887 9.93245 4.79497C10.094 4.55107 10.1807 4.26526 10.1818 3.97273V3.81818C10.1818 3.33597 10.3734 2.87351 10.7144 2.53253C11.0553 2.19156 11.5178 2 12 2C12.4822 2 12.9447 2.19156 13.2856 2.53253C13.6266 2.87351 13.8182 3.33597 13.8182 3.81818V3.9C13.8193 4.19253 13.906 4.47834 14.0676 4.72224C14.2291 4.96614 14.4584 5.15749 14.7273 5.27273C15.0015 5.39374 15.3056 5.42984 15.6005 5.37637C15.8954 5.3229 16.1676 5.18231 16.3818 4.97273L16.4364 4.91818C16.6052 4.74913 16.8057 4.61503 17.0265 4.52353C17.2472 4.43203 17.4838 4.38493 17.7227 4.38493C17.9617 4.38493 18.1983 4.43203 18.419 4.52353C18.6397 4.61503 18.8402 4.74913 19.0091 4.91818C19.1781 5.08704 19.3122 5.28757 19.4037 5.50829C19.4952 5.72901 19.5423 5.96561 19.5423 6.20455C19.5423 6.44348 19.4952 6.68008 19.4037 6.9008C19.3122 7.12152 19.1781 7.32205 19.0091 7.49091L18.9545 7.54545C18.745 7.75971 18.6044 8.03183 18.5509 8.32674C18.4974 8.62164 18.5335 8.9258 18.6545 9.2V9.27273C18.7698 9.54161 18.9611 9.77093 19.205 9.93245C19.4489 10.094 19.7347 10.1807 20.0273 10.1818H20.1818C20.664 10.1818 21.1265 10.3734 21.4675 10.7144C21.8084 11.0553 22 11.5178 22 12C22 12.4822 21.8084 12.9447 21.4675 13.2856C21.1265 13.6266 20.664 13.8182 20.1818 13.8182H20.1C19.8075 13.8193 19.5217 13.906 19.2778 14.0676C19.0339 14.2291 18.8425 14.4584 18.7273 14.7273Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  )
}

// Custom Menu Panel
function CustomMenuPanel() {
  return (
    <div className="tlui-menu-zone">
      <div className="tlui-buttons__horizontal">
        <SettingsButton />
        <DefaultQuickActions />
        <DefaultActionsMenu />
      </div>
    </div>
  )
}

const defaultOverrides = {
  tools(editor, tools) {
    tools.select = { ...tools.select, icon: 'custom-cursor' }
    tools.hand = { ...tools.hand, icon: 'custom-hand' }
    // Override text tool to use custom-text with full color support
    tools.text = {
      ...tools.text,
      icon: 'custom-type',
      onSelect: () => {
        editor.setCurrentTool('custom-text')
      },
    }
    tools.draw = { ...tools.draw, icon: 'custom-draw' }

    tools['custom-frame'] = {
      id: 'custom-frame',
      icon: 'custom-frame',
      label: 'Frame',
      kbd: 'f',
      onSelect: () => {
        editor.setCurrentTool('custom-frame')
      },
    }

    tools['custom-rectangle'] = {
      id: 'custom-rectangle',
      icon: 'custom-rectangle',
      label: 'Rectangle',
      kbd: 'r',
      onSelect: () => {
        editor.setCurrentTool('custom-rectangle')
      },
    }

    tools['custom-circle'] = {
      id: 'custom-circle',
      icon: 'custom-circle',
      label: 'Circle',
      kbd: 'o',
      onSelect: () => {
        editor.setCurrentTool('custom-circle')
      },
    }

    tools['custom-triangle'] = {
      id: 'custom-triangle',
      icon: 'custom-triangle',
      label: 'Triangle',
      onSelect: () => {
        editor.setCurrentTool('custom-triangle')
      },
    }

    tools['custom-polygon'] = {
      id: 'custom-polygon',
      icon: 'custom-hexagon',
      label: 'Polygon',
      onSelect: () => {
        editor.setCurrentTool('custom-polygon')
      },
    }

    delete tools.frame

    return tools
  },
}

const shapeUtilsArray = [
  CustomFrameUtil,
  HtmlShapeUtil,
  CustomRectangleUtil,
  CustomCircleUtil,
  CustomTriangleUtil,
  CustomPolygonUtil,
  CustomTextUtil,
]

const toolsArray = [
  CustomFrameTool,
  CustomRectangleTool,
  CustomCircleTool,
  CustomTriangleTool,
  CustomPolygonTool,
  CustomTextTool,
]

// Custom context menu with AI options for frames and HTML shapes
function CustomContextMenu({ onAskChat, onCreateUI, onIterate }) {
  const editor = useEditor()

  const selectedShapes = useValue(
    'selectedShapes',
    () => editor.getSelectedShapes(),
    [editor]
  )

  const hasFrameSelected = selectedShapes.length === 1 && (selectedShapes[0].type === 'frame' || selectedShapes[0].type === 'custom-frame')
  const hasHtmlSelected = selectedShapes.length === 1 && selectedShapes[0].type === 'html'
  const selectedShape = (hasFrameSelected || hasHtmlSelected) ? selectedShapes[0] : null

  return (
    <DefaultContextMenu>
      {hasFrameSelected && (
        <TldrawUiMenuGroup id="ai-actions">
          <TldrawUiMenuItem
            id="ask-chat"
            label="Ask Chat"
            onSelect={() => onAskChat(selectedShape)}
          />
          <TldrawUiMenuItem
            id="create-ui"
            label="Create UI"
            onSelect={() => onCreateUI(selectedShape)}
          />
        </TldrawUiMenuGroup>
      )}
      {hasHtmlSelected && (
        <TldrawUiMenuGroup id="ai-actions">
          <TldrawUiMenuItem
            id="ask-chat"
            label="Ask Chat"
            onSelect={() => onAskChat(selectedShape)}
          />
          <TldrawUiMenuItem
            id="iterate"
            label="Iterate"
            onSelect={() => onIterate(selectedShape)}
          />
        </TldrawUiMenuGroup>
      )}
      <DefaultContextMenuContent />
    </DefaultContextMenu>
  )
}

// Custom toolbar
function CustomToolbar({ onChatOpen, stateRef }) {
  const tools = useTools()
  const { isChatMode, codeEditorShape, isSidebarOpen, codeEditorWidth, sidebarWidth } = stateRef.current
  const isCodeEditorOpen = !!codeEditorShape

  const isSelectSelected = useIsToolSelected(tools.select)
  const isDrawSelected = useIsToolSelected(tools.draw)
  const isCustomFrameSelected = useIsToolSelected(tools['custom-frame'])
  const isTextSelected = useIsToolSelected(tools.text)
  const isHandSelected = useIsToolSelected(tools.hand)

  const getToolbarStyle = () => {
    const baseStyle = { transition: 'transform 0.2s ease-out' }

    if (!isCodeEditorOpen && !isSidebarOpen) {
      return baseStyle
    }

    const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1920
    const leftEdge = isCodeEditorOpen ? (codeEditorWidth / 100) * windowWidth : 0
    const rightEdge = isSidebarOpen ? windowWidth - sidebarWidth : windowWidth
    const availableCenter = (leftEdge + rightEdge) / 2
    const windowCenter = windowWidth / 2
    const offset = availableCenter - windowCenter

    return { ...baseStyle, transform: `translateX(${offset}px)` }
  }

  if (isChatMode) {
    return null
  }

  if (isCodeEditorOpen) {
    return (
      <div style={getToolbarStyle()}>
        <DefaultToolbar>
          <TldrawUiMenuItem
            id="chat"
            label="Chat"
            icon="custom-chat"
            kbd="/"
            onSelect={onChatOpen}
          />
          {tools.select && (
            <TldrawUiMenuItem
              key="select"
              {...tools.select}
              isSelected={isSelectSelected}
            />
          )}
          {tools.hand && (
            <TldrawUiMenuItem
              key="hand"
              {...tools.hand}
              isSelected={isHandSelected}
            />
          )}
        </DefaultToolbar>
      </div>
    )
  }

  return (
    <div style={getToolbarStyle()}>
      <DefaultToolbar>
        <TldrawUiMenuItem
          id="chat"
          label="Chat"
          icon="custom-chat"
          kbd="/"
          onSelect={onChatOpen}
        />
        {tools.select && (
          <TldrawUiMenuItem
            key="select"
            {...tools.select}
            isSelected={isSelectSelected}
          />
        )}
        {tools.draw && (
          <TldrawUiMenuItem
            key="draw"
            {...tools.draw}
            isSelected={isDrawSelected}
          />
        )}
        {tools['custom-frame'] && (
          <TldrawUiMenuItem
            key="custom-frame"
            {...tools['custom-frame']}
            isSelected={isCustomFrameSelected}
          />
        )}
        <ShapeTool />
        {tools.text && (
          <TldrawUiMenuItem
            key="text"
            {...tools.text}
            isSelected={isTextSelected}
          />
        )}
        {tools.hand && (
          <TldrawUiMenuItem
            key="hand"
            {...tools.hand}
            isSelected={isHandSelected}
          />
        )}
      </DefaultToolbar>
    </div>
  )
}

function CanvasOverlays() {
  return <ShapeSizeIndicator />
}

// Standalone generating indicator for iterate (when chat is closed)
function GeneratingIndicator({ message }) {
  const [dots, setDots] = useState('')

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => {
        if (prev === '') return '.'
        if (prev === '.') return '..'
        if (prev === '..') return '...'
        return ''
      })
    }, 400)
    return () => clearInterval(interval)
  }, [])

  const displayMessage = (message || 'Generating').replace(/\.+$/, '')

  return (
    <div className="standalone-generating-indicator">
      {displayMessage}{dots}
    </div>
  )
}

function App() {
  const { user } = useAuth()
  const [editor, setEditor] = useState(null)
  const [isChatMode, setIsChatMode] = useState(false)
  const [codeEditorShape, setCodeEditorShape] = useState(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // Panel width state
  const [codeEditorWidth, setCodeEditorWidth] = useState(50)
  const [sidebarWidth, setSidebarWidth] = useState(280)

  // Visual editing state
  const [selectedElement, setSelectedElement] = useState(null)
  const [selectedIframeShape, setSelectedIframeShape] = useState(null)
  const [pendingDiffs, setPendingDiffs] = useState([])
  const [visualEditMode, setVisualEditMode] = useState(false)
  const iframeRef = useRef(null)

  const [selectedElementsContext, setSelectedElementsContext] = useState([])
  const [selectedShapeContext, setSelectedShapeContext] = useState(null)

  // Visual edit queue
  const [editQueue, setEditQueue] = useState([])
  const [originalElementValues, setOriginalElementValues] = useState({})

  const [appliedEdits, setAppliedEdits] = useState([])

  const sandpackUpdateRef = useRef({ timer: null, files: null })
  const hasHydratedProjectRef = useRef(false)
  const autosaveTimerRef = useRef(null)

  const sandpackFilesToEditorFiles = useCallback((sandpackFiles = {}) => {
    return Object.entries(sandpackFiles)
      .filter(([path]) => path !== '/__figmaide_tracker.js')
      .map(([path, value]) => {
        const content = typeof value === 'string' ? value : value?.code || ''
        return { path, content }
      })
  }, [])



  const editorFilesToSandpackFiles = useCallback((files, existing = {}) => {
    const updated = {}
    for (const file of files) {
      const path = file.path.startsWith('/') ? file.path : `/${file.path}`
      const existingEntry = existing[path]
      const active = typeof existingEntry === 'object' && existingEntry?.active
      const hidden = typeof existingEntry === 'object' && existingEntry?.hidden
      updated[path] = {
        code: file.content || '',
        ...(active ? { active: true } : {}),
        ...(hidden ? { hidden: true } : {})
      }
    }
    return updated
  }, [])

  // Code editor event handlers
  useEffect(() => {
    const handleToggleCodeEditor = (e) => {
      const shape = e.detail.shape
      setCodeEditorShape(prevShape => {
        if (prevShape?.id === shape.id) {
          return null
        }
        return shape
      })
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && codeEditorShape) {
        setCodeEditorShape(null)
      }
    }

    window.addEventListener('open-code-editor', handleToggleCodeEditor)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('open-code-editor', handleToggleCodeEditor)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [codeEditorShape])

  // Refs for edit queue
  const editQueueRef = useRef(editQueue)
  const originalElementValuesRef = useRef(originalElementValues)
  editQueueRef.current = editQueue
  originalElementValuesRef.current = originalElementValues

  const storeOriginalValue = useCallback((elementKey, property, value) => {
    setOriginalElementValues(prev => {
      const key = `${elementKey}-${property}`
      if (prev[key] !== undefined) return prev
      return { ...prev, [key]: value }
    })
  }, [])

  const addEdit = useCallback((edit) => {
    const editId = `edit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const newEdit = {
      id: editId,
      ...edit,
      timestamp: Date.now()
    }

    setEditQueue(prev => {
      const existingIndex = prev.findIndex(
        e => e.elementKey === edit.elementKey && e.property === edit.property
      )

      if (existingIndex >= 0) {
        const updated = [...prev]
        updated[existingIndex] = {
          ...updated[existingIndex],
          newValue: edit.newValue,
          timestamp: Date.now()
        }
        return updated
      }

      return [...prev, newEdit]
    })

    window.dispatchEvent(new CustomEvent('edit-queue-changed'))

    return editId
  }, [])

  const clearEdits = useCallback(() => {
    const currentEditQueue = editQueueRef.current
    const currentOriginalValues = originalElementValuesRef.current

    currentEditQueue.forEach(edit => {
      const originalKey = `${edit.elementKey}-${edit.property}`
      const originalValue = currentOriginalValues[originalKey] ?? edit.oldValue

      const iframe = document.querySelector(`iframe[data-shape-id="${edit.shapeId}"]`)
      if (iframe?.contentWindow) {
        iframe.contentWindow.postMessage({
          type: 'update-element-style',
          elementId: edit.elementId,
          property: edit.property,
          value: originalValue ?? ''
        }, '*')
      }
    })

    setEditQueue([])
    setOriginalElementValues({})
    window.dispatchEvent(new CustomEvent('edit-queue-changed'))
  }, [])

  const applyEdits = useCallback(async () => {
    const currentEditQueue = editQueueRef.current

    if (currentEditQueue.length === 0) return

    const results = []

    // Group edits by shapeId to apply multiple changes at once
    const editsByShape = {}
    for (const edit of currentEditQueue) {
      if (!editsByShape[edit.shapeId]) {
        editsByShape[edit.shapeId] = []
      }
      editsByShape[edit.shapeId].push(edit)
    }

    for (const [shapeId, edits] of Object.entries(editsByShape)) {
      try {
        const shape = editor?.getShape(shapeId)
        if (!shape?.props?.html) continue

        const { applyStyleChange } = await import('./ai/diffGenerator')

        // Apply all edits to this shape's HTML
        let currentHtml = shape.props.html

        for (const edit of edits) {
          currentHtml = applyStyleChange(
            currentHtml,
            edit.elementSelector,
            edit.property,
            edit.newValue,
            edit.textContent
          )

          results.push({
            ...edit,
            status: 'success'
          })
        }

        // Update the shape with the modified HTML
        editor.updateShape({
          id: shapeId,
          type: shape.type,
          props: {
            ...shape.props,
            html: currentHtml
          }
        })

      } catch (error) {
        console.error('Error applying edits:', error)
        for (const edit of edits) {
          results.push({
            ...edit,
            error: error.message,
            status: 'error'
          })
        }
      }
    }

    setEditQueue([])
    setOriginalElementValues({})

    if (results.length > 0) {
      setAppliedEdits(prev => [...prev, {
        id: `batch-${Date.now()}`,
        timestamp: Date.now(),
        edits: results
      }])
    }

    window.dispatchEvent(new CustomEvent('edit-queue-changed'))

    return results
  }, [editor])

  const stateRef = useRef({
    isChatMode, codeEditorShape, isSidebarOpen, codeEditorWidth, sidebarWidth,
    selectedElementsContext, editQueue, clearEdits, applyEdits, addEdit, storeOriginalValue
  })
  stateRef.current = {
    isChatMode, codeEditorShape, isSidebarOpen, codeEditorWidth, sidebarWidth,
    selectedElementsContext, editQueue, clearEdits, applyEdits, addEdit, storeOriginalValue
  }

  const activeCodeEditorShape = useMemo(() => {
    if (!codeEditorShape || !editor) return codeEditorShape
    return editor.getShape(codeEditorShape.id) || codeEditorShape
  }, [codeEditorShape, editor])

  const sandpackEditorFiles = useMemo(() => {
    if (!activeCodeEditorShape || (activeCodeEditorShape.type !== 'sandpack' && activeCodeEditorShape.type !== 'web-container')) return []
    return sandpackFilesToEditorFiles(activeCodeEditorShape.props?.files || {})
  }, [activeCodeEditorShape, sandpackFilesToEditorFiles])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('iframe-selection-changed'))
  }, [selectedElementsContext])

  // Listen for settings open event
  useEffect(() => {
    const handleOpenSettings = () => {}
    window.addEventListener('open-settings', handleOpenSettings)
    return () => window.removeEventListener('open-settings', handleOpenSettings)
  }, [])


  // Listen for iframe element selection messages
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data.type === 'element-clicked') {
        setSelectedElement(event.data)
      }
    }

    const handleIframeElementEvent = (e) => {
      const { type, tagName, className, id, shapeId, bounds, computedStyles, iframeRef, textContent } = e.detail

      if (type === 'element-clicked' && tagName) {
        const elementKey = `${shapeId}-${id}`

        setSelectedElementsContext(prev => {
          const exists = prev.some(el => el.key === elementKey)
          if (exists) {
            return prev.filter(el => el.key !== elementKey)
          }

          const newElement = {
            key: elementKey,
            tagName: tagName.toLowerCase(),
            className,
            elementId: id,
            shapeId,
            bounds,
            styles: computedStyles,
            textContent: textContent?.trim()?.slice(0, 50)
          }

          return [...prev, newElement]
        })
      }

      if (type === 'element-drag-end' && e.detail.deltaX !== undefined) {
        const { elementId, deltaX, deltaY, positionStrategy, positionValue, originalPosition, elementInfo, shapeId: dragShapeId, iframeRef: dragIframeRef } = e.detail

        if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) {
          const selector = elementInfo?.className
            ? `.${elementInfo.className.split(' ')[0]}`
            : elementInfo?.tagName || 'element'

          Object.entries(positionValue).forEach(([property, value]) => {
            const elementKey = `${dragShapeId}-${elementId}`

            let oldValue = '0px'
            if (elementInfo?.computedStyles) {
              oldValue = elementInfo.computedStyles[property] || '0px'
            }

            stateRef.current.addEdit({
              shapeId: dragShapeId,
              elementId: elementId,
              elementKey: elementKey,
              elementSelector: selector,
              property: property,
              oldValue: oldValue,
              newValue: value,
              description: `Move ${elementInfo?.tagName || 'element'} (${property}: ${value})`
            })
          })

          const iframe = dragIframeRef || document.querySelector(`iframe[data-shape-id="${dragShapeId}"]`)
          if (iframe?.contentWindow) {
            iframe.contentWindow.postMessage({
              type: 'apply-element-position',
              elementId: elementId,
              styles: positionValue,
              originalTransform: ''
            }, '*')
          }
        }
      }
    }

    window.addEventListener('message', handleMessage)
    window.addEventListener('iframe-element-event', handleIframeElementEvent)

    return () => {
      window.removeEventListener('message', handleMessage)
      window.removeEventListener('iframe-element-event', handleIframeElementEvent)
    }
  }, [])

  // Refs to track current state for debounced callbacks
  const selectedElementsContextRef = useRef(selectedElementsContext)
  const selectedShapeContextRef = useRef(selectedShapeContext)
  selectedElementsContextRef.current = selectedElementsContext
  selectedShapeContextRef.current = selectedShapeContext

  // Clear iframe element selection when selection changes (debounced)
  useEffect(() => {
    if (!editor) return

    let debounceTimeout
    const checkAndClearSelection = () => {
      clearTimeout(debounceTimeout)
      debounceTimeout = setTimeout(() => {
        const selectedShapes = editor.getSelectedShapes()
        const currentTool = editor.getCurrentToolId()
        const hasHtmlShape = selectedShapes.some(s => s.type === 'html')

        if (!hasHtmlShape || currentTool !== 'select') {
          if (selectedElementsContextRef.current.length > 0) {
            setSelectedElementsContext([])
          }
        }
      }, 50) // Small debounce to batch rapid changes
    }

    const unsubscribe = editor.store.listen(checkAndClearSelection, { scope: 'document' })

    return () => {
      clearTimeout(debounceTimeout)
      unsubscribe()
    }
  }, [editor])

  // Track selected html shape for chat context (debounced)
  useEffect(() => {
    if (!editor) return

    let debounceTimeout
    const updateSelectedShape = () => {
      clearTimeout(debounceTimeout)
      debounceTimeout = setTimeout(() => {
        const selectedShapes = editor.getSelectedShapes()

        // Track when a single html shape is selected
        if (selectedShapes.length === 1) {
          const shape = selectedShapes[0]
          if (shape.type === 'html') {
            // Only update if the shape actually changed
            const currentContext = selectedShapeContextRef.current
            if (currentContext?.id !== shape.id || currentContext?.html !== shape.props.html) {
              setSelectedShapeContext({
                id: shape.id,
                type: 'component',
                html: shape.props.html,
                width: shape.props.w,
                height: shape.props.h
              })
            }
            return
          }
        }

        // Clear if no valid selection (only if currently set)
        if (selectedShapeContextRef.current !== null) {
          setSelectedShapeContext(null)
        }
      }, 50) // Small debounce to batch rapid changes
    }

    // Initial check
    updateSelectedShape()

    // Listen for session scope (selection changes) - more targeted than 'all'
    const unsubscribe = editor.store.listen(updateSelectedShape, { scope: 'session' })

    return () => {
      clearTimeout(debounceTimeout)
      unsubscribe()
    }
  }, [editor])

  // Clear on canvas click outside iframes
  useEffect(() => {
    const handleCanvasClick = (e) => {
      const isIframeClick = e.target.closest('iframe') || e.target.tagName === 'IFRAME'
      const isSidePanelClick = e.target.closest('.figma-style-panel') ||
                               e.target.closest('.sidebar-chat') ||
                               e.target.closest('.top-bar')

      if (!isIframeClick && !isSidePanelClick && selectedElementsContext.length > 0) {
        const isTldrawCanvas = e.target.closest('.tl-canvas') ||
                               e.target.closest('.tl-container')
        if (isTldrawCanvas) {
          // Auto-apply edits before clearing selection
          if (editQueueRef.current.length > 0) {
            applyEdits()
          }
          setSelectedElementsContext([])
        }
      }
    }

    document.addEventListener('pointerdown', handleCanvasClick, true)
    return () => {
      document.removeEventListener('pointerdown', handleCanvasClick, true)
    }
  }, [selectedElementsContext.length, applyEdits])

  const handleAskChat = useCallback(() => {}, [])

  const handleCreateUI = useCallback((frame) => {
    if (!editor) return
    const bounds = editor.getShapePageBounds(frame)
    if (!bounds) return
    editor.createShape({
      type: 'html',
      x: bounds.x, y: bounds.y,
      props: {
        w: bounds.width, h: bounds.height,
        html: `<!DOCTYPE html><html><head><style>body { margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: white; }</style></head><body><h1>New Component</h1><p>Edit this HTML to create your UI</p></body></html>`
      }
    })
  }, [editor])

  const handleIterate = useCallback(() => {}, [editor])

  // No project loading or auto-save in standalone mode

  const handleSandpackFilesChange = useCallback((files) => {
    if (!editor || !codeEditorShape) return
    const currentShape = editor.getShape(codeEditorShape.id) || codeEditorShape
    if (!currentShape?.props?.files) return

    sandpackUpdateRef.current.files = files
    if (sandpackUpdateRef.current.timer) {
      clearTimeout(sandpackUpdateRef.current.timer)
    }

    sandpackUpdateRef.current.timer = setTimeout(() => {
      const latestFiles = sandpackUpdateRef.current.files
      if (!latestFiles) return
      const latestShape = editor.getShape(codeEditorShape.id)
      if (!latestShape) return

      const sourceId = latestShape.props?.sourceId
      const shapeType = latestShape.type
      const targetShapes = sourceId
        ? editor.getCurrentPageShapes().filter(
            (shape) => (shape.type === 'sandpack' || shape.type === 'web-container') && shape.props?.sourceId === sourceId
          )
        : [latestShape]

      for (const targetShape of targetShapes) {
        const updatedFiles = editorFilesToSandpackFiles(latestFiles, targetShape.props.files)
        editor.updateShape({
          id: targetShape.id,
          type: targetShape.type,
          props: {
            ...targetShape.props,
            files: updatedFiles
          }
        })
      }

    }, 400)
  }, [editor, codeEditorShape, editorFilesToSandpackFiles])

  useEffect(() => {
    return () => {
      if (sandpackUpdateRef.current.timer) {
        clearTimeout(sandpackUpdateRef.current.timer)
        sandpackUpdateRef.current.timer = null
      }
    }
  }, [])

  const handleAcceptDiff = useCallback((diff) => {
    setPendingDiffs(prev => prev.filter(d => d.id !== diff.id))
  }, [])

  const handleRejectDiff = useCallback((diff) => {
    setPendingDiffs(prev => prev.filter(d => d.id !== diff.id))

    if (iframeRef.current && diff.elementId) {
      iframeMessaging.updateElementStyle(
        iframeRef.current,
        diff.elementId,
        diff.property,
        diff.oldValue
      )
    }
  }, [])

  // Components object
  const components = useMemo(() => ({
    Background: () => (
      <div style={{ position: 'absolute', inset: 0, backgroundColor: '#181818' }} />
    ),
    Toolbar: (props) => (
      <CustomToolbar
        {...props}
        onChatOpen={() => {
          if (stateRef.current.codeEditorShape) {
            setIsSidebarOpen(prev => !prev)
          } else {
            if (stateRef.current.isSidebarOpen) {
              setIsSidebarOpen(false)
            } else {
              // Auto-set selected shape as context when opening chat
              const selectedShapes = editor?.getSelectedShapes() || []
              const htmlShape = selectedShapes.find(s => s.type === 'html')
              if (htmlShape) {
                setFrameContext(htmlShape)
              }
              setIsChatMode(true)
            }
          }
        }}
        stateRef={stateRef}
      />
    ),
    InFrontOfTheCanvas: () => (
      <>
        <TopBar
          onOpenSettings={() => setShowAccount(true)}
          onOpenTrash={() => {
            console.log('Open trash')
          }}
          onToggleSidebar={() => {
            setIsSidebarOpen(prev => !prev)
            setIsChatMode(false) // Close chat toolbar when opening sidebar
          }}
          isSidebarOpen={isSidebarOpen}
          stateRef={stateRef}
        />
        <CanvasOverlays />
      </>
    ),
    ContextMenu: () => (
      <CustomContextMenu
        onAskChat={handleAskChat}
        onCreateUI={handleCreateUI}
        onIterate={handleIterate}
      />
    ),
    MenuPanel: null,
    StylePanel: (props) => (
      <FigmaStylePanel
        {...props}
        stateRef={stateRef}
        sidebarWidth={isSidebarOpen ? sidebarWidth : 0}
        isCodeEditorOpen={!!stateRef.current.codeEditorShape}
      />
    ),
    PageMenu: null,
    DebugPanel: null,
    MainMenu: null,
    NavigationPanel: null,
    ZoomMenu: null,
    HelpMenu: null,
    ActionsMenu: null,
    QuickActions: null,
    SharePanel: null,
  }), [isSidebarOpen, sidebarWidth])

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      {/* Tldraw Canvas */}
      <Tldraw
        persistenceKey="prototype-baby-canvas"
        components={components}
        overrides={defaultOverrides}
        assetUrls={customAssetUrls}
        shapeUtils={shapeUtilsArray}
        tools={toolsArray}
        theme="dark"
        onMount={(editor) => {
          setEditor(editor)
          editor.user.updateUserPreferences({ colorScheme: 'dark' })
          editor.setStyleForNextShapes(DefaultColorStyle, 'white')

          // Create a starter HTML shape in the center
          const shapeId = createShapeId('starter-preview')
          if (!editor.getShape(shapeId)) {
            editor.createShape({
              id: shapeId,
              type: 'html',
              x: 100,
              y: 100,
              props: {
                w: 1200,
                h: 800,
                html: `<!DOCTYPE html>
<html>
<head>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f0f0f; color: #fff; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
.container { text-align: center; padding: 40px; }
h1 { font-size: 48px; font-weight: 700; margin-bottom: 12px; background: linear-gradient(135deg, #818cf8, #c084fc); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
p { font-size: 18px; color: rgba(255,255,255,0.5); margin-bottom: 32px; }
.cards { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; }
.card { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 24px; width: 200px; text-align: left; transition: border-color 0.2s; cursor: pointer; }
.card:hover { border-color: rgba(129,140,248,0.5); }
.card h3 { font-size: 16px; margin-bottom: 8px; }
.card p { font-size: 13px; color: rgba(255,255,255,0.4); margin-bottom: 0; }
.badge { display: inline-block; font-size: 11px; padding: 3px 10px; border-radius: 20px; background: rgba(129,140,248,0.15); color: #818cf8; margin-bottom: 24px; }
</style>
</head>
<body>
  <div class="container">
    <span class="badge">prototype-baby</span>
    <h1>Hello from inside!</h1>
    <p>Edit this component with the code editor or style panel</p>
    <div class="cards">
      <div class="card"><h3>Shapes</h3><p>Draw rectangles, circles, text and more</p></div>
      <div class="card"><h3>Styles</h3><p>Use the sidebar to tweak styles visually</p></div>
      <div class="card"><h3>Code</h3><p>Open the code editor to edit HTML/CSS</p></div>
    </div>
  </div>
</body>
</html>`
              }
            })
            editor.zoomToFit()
          }
        }}
      />

      {/* Code Editor */}
      {activeCodeEditorShape && editor && (
        <CodeEditor
          shape={activeCodeEditorShape}
          editor={editor}
          onClose={() => setCodeEditorShape(null)}
          width={codeEditorWidth}
          onWidthChange={setCodeEditorWidth}
          files={sandpackEditorFiles}
          onFilesChange={handleSandpackFilesChange}
        />
      )}
    </div>
  )
}

export default App
