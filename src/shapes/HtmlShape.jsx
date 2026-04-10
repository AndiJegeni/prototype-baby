import { BaseBoxShapeUtil, HTMLContainer, resizeBox, T, useEditor, useValue } from 'tldraw'
import { useRef, useEffect, useMemo, memo, useCallback, useState } from 'react'
import { injectRuntimeTracker } from '../iframe/runtimeTracker'

// Custom comparison for memo - only re-render if shape props actually changed
const shapePropsAreEqual = (prevProps, nextProps) => {
  const prev = prevProps.shape
  const next = nextProps.shape
  return (
    prev.id === next.id &&
    prev.props.html === next.props.html &&
    prev.props.w === next.props.w &&
    prev.props.h === next.props.h
  )
}

// React component for the HTML shape - memoized to prevent unnecessary re-renders
const HtmlShapeComponent = memo(function HtmlShapeComponent({ shape }) {
  const iframeRef = useRef(null)
  const [iframeKey, setIframeKey] = useState(0)
  const editor = useEditor()
  const baseHtmlRef = useRef(shape.props.html)
  const iframeMountedRef = useRef(false)
  const trackerActiveRef = useRef(false)
  const iframeReadyRef = useRef(false)
  const contentInitializedRef = useRef(false)

  // Check if cursor/select tool is active
  const isSelectToolActive = useValue(
    'isSelectTool',
    () => editor?.getCurrentToolId() === 'select',
    [editor]
  )

  // Check if this shape is currently selected
  const isShapeSelected = useValue(
    'isShapeSelected',
    () => editor?.getSelectedShapeIds().includes(shape.id),
    [editor, shape.id]
  )

  const openCodeEditor = () => {
    window.dispatchEvent(new CustomEvent('open-code-editor', { detail: { shape } }))
  }

  // Function to activate tracker
  const activateTracker = useCallback(() => {
    const iframe = iframeRef.current
    if (!iframe?.contentWindow) {
      console.log('HtmlShape: Cannot activate - no contentWindow')
      return false
    }
    
    iframe.contentWindow.postMessage({ type: 'activate-tracker' }, window.location.origin)
    trackerActiveRef.current = true
    return true
  }, [shape.id])

  // Function to deactivate tracker
  const deactivateTracker = useCallback(() => {
    const iframe = iframeRef.current
    if (!iframe?.contentWindow) return
    
    iframe.contentWindow.postMessage({ type: 'deactivate-tracker' }, window.location.origin)
    trackerActiveRef.current = false
  }, [shape.id])

  // Activate/deactivate runtime tracker based on tool and selection
  useEffect(() => {
    const shouldActivate = isSelectToolActive && isShapeSelected
    console.log('HtmlShape: Tool check - select:', isSelectToolActive, 'selected:', isShapeSelected, 'shouldActivate:', shouldActivate)

    if (shouldActivate && !trackerActiveRef.current) {
      // Small delay to ensure iframe is ready
      const timer = setTimeout(() => {
        if (isSelectToolActive && isShapeSelected) {
          activateTracker()
        }
      }, 100)
      return () => clearTimeout(timer)
    } else if (!shouldActivate && trackerActiveRef.current) {
      deactivateTracker()
    }
  }, [isSelectToolActive, isShapeSelected, activateTracker, deactivateTracker])

  // Handle messages from iframe
  useEffect(() => {
    const handleMessage = (event) => {
      // Only handle messages for this shape's iframe
      if (event.source !== iframeRef.current?.contentWindow) return
      
      console.log('HtmlShape: Received message', event.data.type, 'for shape', shape.id)
      
      // Forward element selection events to parent with shape info
      if (event.data.type === 'element-clicked' || event.data.type === 'element-hovered') {
        window.dispatchEvent(new CustomEvent('iframe-element-event', {
          detail: {
            ...event.data,
            shapeId: shape.id,
            iframeRef: iframeRef.current
          }
        }))
      }
      
      // Forward drag events to parent with shape info
      if (event.data.type === 'element-drag-start' || 
          event.data.type === 'element-dragging' || 
          event.data.type === 'element-drag-end') {
        window.dispatchEvent(new CustomEvent('iframe-element-event', {
          detail: {
            ...event.data,
            type: event.data.type,
            shapeId: shape.id,
            iframeRef: iframeRef.current
          }
        }))
      }
      
      if (event.data.type === 'tracker-ready') {
        console.log('HtmlShape: Tracker ready for shape', shape.id)
        iframeReadyRef.current = true
        // Tracker is ready - activate if conditions are met
        if (isSelectToolActive && isShapeSelected && !trackerActiveRef.current) {
          activateTracker()
        }
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [shape.id, isSelectToolActive, isShapeSelected, activateTracker])

  // Memoize the HTML content with runtime tracker injected
  const htmlContent = useMemo(
    () => injectRuntimeTracker(shape.props.html),
    [shape.props.html]
  )

  // Handle iframe load - called when srcdoc content is loaded
  const handleIframeLoad = useCallback(() => {
    const iframe = iframeRef.current
    if (iframe?.contentWindow) {
      try {
        const href = iframe.contentWindow.location.href
        const isSrcDoc = href === 'about:srcdoc'
        const isAboutBlank = href === 'about:blank'
        const isSameOrigin = iframe.contentWindow.location.origin === window.location.origin
        if (!isSrcDoc && !isAboutBlank && isSameOrigin) {
          console.warn('HtmlShape: Blocking iframe navigation to app route', href)
          setIframeKey(prev => prev + 1)
          return
        }
      } catch (error) {
        // If we can't read location, treat it as a safe case and continue.
      }
    }

    console.log('HtmlShape: iframe loaded for shape', shape.id)
    iframeMountedRef.current = true
    contentInitializedRef.current = true
    iframeReadyRef.current = true

    // Tracker will initialize via the injected script
  }, [shape.id])

  // Track when HTML changes - srcdoc will automatically reload
  useEffect(() => {
    const htmlChanged = baseHtmlRef.current !== shape.props.html
    if (htmlChanged) {
      console.log('HtmlShape: HTML content changed for shape', shape.id)
      baseHtmlRef.current = shape.props.html
      trackerActiveRef.current = false
    }
  }, [shape.props.html, shape.id])

  // Show selection indicator when shape is selected with cursor tool
  const showSelectionBorder = isSelectToolActive && isShapeSelected

  return (
    <HTMLContainer
      style={{
        width: shape.props.w,
        height: shape.props.h,
        pointerEvents: 'all',
        overflow: 'visible',
        background: 'transparent',
        border: showSelectionBorder ? '2px solid #2563eb' : 'none',
        borderRadius: '8px',
        position: 'relative',
      }}
    >
      {/* Floating code editor button */}
      <div
        style={{
          position: 'absolute',
          top: '-48px',
          right: '0px',
          display: 'flex',
          gap: '6px',
          pointerEvents: 'all',
          zIndex: 10000,
        }}
      >
        <button
          className="edit-mode-button"
          onPointerDown={(e) => {
            e.stopPropagation()
            e.preventDefault()
            openCodeEditor()
          }}
          title="Edit Code"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14 17L17 14L14 11M10 7L7 10L10 13M7.8 21H16.2C17.8802 21 18.7202 21 19.362 20.673C19.9265 20.3854 20.3854 19.9265 20.673 19.362C21 18.7202 21 17.8802 21 16.2V7.8C21 6.11984 21 5.27976 20.673 4.63803C20.3854 4.07354 19.9265 3.6146 19.362 3.32698C18.7202 3 17.8802 3 16.2 3H7.8C6.11984 3 5.27976 3 4.63803 3.32698C4.07354 3.6146 3.6146 4.07354 3.32698 4.63803C3 5.27976 3 6.11984 3 7.8V16.2C3 17.8802 3 18.7202 3.32698 19.362C3.6146 19.9265 4.07354 20.3854 4.63803 20.673C5.27976 21 6.11984 21 7.8 21Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      <iframe
        key={`html-shape-${shape.id}-${iframeKey}`}
        ref={iframeRef}
        srcDoc={htmlContent}
        onLoad={handleIframeLoad}
        data-shape-id={shape.id}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          pointerEvents: 'all',
        }}
        sandbox="allow-scripts allow-same-origin"
        title="HTML Preview"
      />
    </HTMLContainer>
  )
}, shapePropsAreEqual)

// Shape utility for rendering HTML
export class HtmlShapeUtil extends BaseBoxShapeUtil {
  static type = 'html'

  static props = {
    w: T.number,
    h: T.number,
    html: T.string,
  }

  // Migration to handle removal of editMode property from older versions
  static migrations = {
    currentVersion: 3,
    migrators: {
      1: {
        up: (shape) => ({
          ...shape,
          props: { ...shape.props, editMode: shape.props.editMode ?? false },
        }),
        down: (shape) => {
          const { editMode, ...rest } = shape.props
          return { ...shape, props: rest }
        },
      },
      2: {
        up: (shape) => {
          const { editMode, ...restProps } = shape.props
          return { ...shape, props: restProps }
        },
        down: (shape) => ({
          ...shape,
          props: { ...shape.props, editMode: false },
        }),
      },
      3: {
        up: (shape) => {
          // Final cleanup - ensure editMode is definitely removed
          const { editMode, ...restProps } = shape.props
          return { ...shape, props: restProps }
        },
        down: (shape) => shape,
      },
    },
  }

  getDefaultProps() {
    return {
      w: 375,
      h: 667,
      html: '<div>Empty</div>',
    }
  }

  component(shape) {
    return <HtmlShapeComponent shape={shape} />
  }

  canResize() {
    return true
  }

  onResize(shape, info) {
    return resizeBox(shape, info)
  }

  indicator(shape) {
    return <rect width={shape.props.w} height={shape.props.h} />
  }
}
