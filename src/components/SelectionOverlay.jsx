import { useState, useEffect, useRef } from 'react'
import { useEditor } from 'tldraw'
import './SelectionOverlay.css'

/**
 * SelectionOverlay Component
 * Renders a visual overlay on the canvas showing the currently selected element
 * within an iframe. Positioned using canvas coordinates.
 */
export function SelectionOverlay({ 
  selectedElement, 
  iframeShape,
  onOpenEditSidebar 
}) {
  const editor = useEditor()
  const [overlayStyle, setOverlayStyle] = useState(null)
  const overlayRef = useRef(null)

  // Calculate overlay position based on iframe position + element bounds
  useEffect(() => {
    if (!selectedElement || !iframeShape || !editor) {
      setOverlayStyle(null)
      return
    }

    // Get the iframe shape's page bounds
    const shapeBounds = editor.getShapePageBounds(iframeShape)
    if (!shapeBounds) {
      setOverlayStyle(null)
      return
    }

    // Convert shape page coordinates to screen coordinates
    const screenBounds = editor.pageToScreen({ x: shapeBounds.x, y: shapeBounds.y })
    const zoom = editor.getCamera().z

    // Calculate the element's position within the iframe
    const elementBounds = selectedElement.bounds

    // Calculate screen position
    const screenX = screenBounds.x + (elementBounds.x * zoom)
    const screenY = screenBounds.y + (elementBounds.y * zoom)
    const screenWidth = elementBounds.width * zoom
    const screenHeight = elementBounds.height * zoom

    setOverlayStyle({
      left: `${screenX}px`,
      top: `${screenY}px`,
      width: `${screenWidth}px`,
      height: `${screenHeight}px`
    })
  }, [selectedElement, iframeShape, editor])

  // Update on camera changes
  useEffect(() => {
    if (!editor) return

    const handleCameraChange = () => {
      if (selectedElement && iframeShape) {
        // Trigger recalculation
        const shapeBounds = editor.getShapePageBounds(iframeShape)
        if (!shapeBounds) {
          setOverlayStyle(null)
          return
        }

        const screenBounds = editor.pageToScreen({ x: shapeBounds.x, y: shapeBounds.y })
        const zoom = editor.getCamera().z
        const elementBounds = selectedElement.bounds

        setOverlayStyle({
          left: `${screenBounds.x + (elementBounds.x * zoom)}px`,
          top: `${screenBounds.y + (elementBounds.y * zoom)}px`,
          width: `${elementBounds.width * zoom}px`,
          height: `${elementBounds.height * zoom}px`
        })
      }
    }

    // Listen to editor events
    editor.on('change', handleCameraChange)

    return () => {
      editor.off('change', handleCameraChange)
    }
  }, [editor, selectedElement, iframeShape])

  if (!overlayStyle) return null

  return (
    <div 
      ref={overlayRef}
      className="selection-overlay"
      style={overlayStyle}
    >
      {/* Resize handles */}
      <div className="selection-handle selection-handle-nw" />
      <div className="selection-handle selection-handle-n" />
      <div className="selection-handle selection-handle-ne" />
      <div className="selection-handle selection-handle-e" />
      <div className="selection-handle selection-handle-se" />
      <div className="selection-handle selection-handle-s" />
      <div className="selection-handle selection-handle-sw" />
      <div className="selection-handle selection-handle-w" />

      {/* Element info badge */}
      <div className="selection-info">
        <span className="selection-tag">{selectedElement.tagName}</span>
        {selectedElement.className && (
          <span className="selection-class">.{selectedElement.className.split(' ')[0]}</span>
        )}
      </div>

      {/* Quick actions */}
      <div className="selection-actions">
        <button 
          className="selection-action"
          onClick={() => onOpenEditSidebar?.(selectedElement)}
          title="Edit styles"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M11 4H6.8C5.11984 4 4.27976 4 3.63803 4.32698C3.07354 4.6146 2.6146 5.07354 2.32698 5.63803C2 6.27976 2 7.11984 2 8.8V17.2C2 18.8802 2 19.7202 2.32698 20.362C2.6146 20.9265 3.07354 21.3854 3.63803 21.673C4.27976 22 5.11984 22 6.8 22H15.2C16.8802 22 17.7202 22 18.362 21.673C18.9265 21.3854 19.3854 20.9265 19.673 20.362C20 19.7202 20 18.8802 20 17.2V13M7.99997 16H9.67452C10.1637 16 10.4083 16 10.6385 15.9447C10.8425 15.8957 11.0376 15.8149 11.2166 15.7053C11.4184 15.5816 11.5914 15.4086 11.9373 15.0627L21.5 5.5C22.3284 4.67157 22.3284 3.32843 21.5 2.5C20.6716 1.67157 19.3284 1.67157 18.5 2.5L8.93723 12.0627C8.59133 12.4086 8.41838 12.5816 8.29469 12.7834C8.18504 12.9624 8.10423 13.1575 8.05523 13.3615C7.99997 13.5917 7.99997 13.8363 7.99997 14.3255V16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

export default SelectionOverlay





