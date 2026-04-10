import { useEditor, useValue } from 'tldraw'
import { createPortal } from 'react-dom'
import { useState, useEffect, useMemo, useCallback } from 'react'
import './ShapeSizeIndicator.css'

// Spacing measurement indicator component
function SpacingMeasurement({ x, y, value, orientation }) {
  return (
    <div 
      className={`spacing-measurement ${orientation}`}
      style={{
        position: 'fixed',
        left: x,
        top: y,
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none',
      }}
    >
      {Math.round(value)}
    </div>
  )
}

// Spacing line component with end caps
function SpacingLine({ x1, y1, x2, y2, orientation }) {
  const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2))
  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI)
  
  return (
    <>
      <div 
        className="spacing-line"
        style={{
          position: 'fixed',
          left: x1,
          top: y1,
          width: length,
          height: 1,
          transformOrigin: '0 50%',
          transform: `rotate(${angle}deg)`,
          pointerEvents: 'none',
        }}
      />
      {/* Start cap */}
      <div 
        className={`spacing-line-cap ${orientation}`}
        style={{
          position: 'fixed',
          left: x1,
          top: y1,
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
        }}
      />
      {/* End cap */}
      <div 
        className={`spacing-line-cap ${orientation}`}
        style={{
          position: 'fixed',
          left: x2,
          top: y2,
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
        }}
      />
    </>
  )
}

export function ShapeSizeIndicator() {
  const editor = useEditor()
  const [isOptionKeyPressed, setIsOptionKeyPressed] = useState(false)
  
  // Memoize handlers to fix cleanup
  const handleBlur = useCallback(() => setIsOptionKeyPressed(false), [])
  
  // Listen for Option/Alt key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey || e.key === 'Alt') {
        setIsOptionKeyPressed(true)
      }
    }
    
    const handleKeyUp = (e) => {
      if (e.key === 'Alt' || !e.altKey) {
        setIsOptionKeyPressed(false)
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [handleBlur])
  
  // Get selected shapes reactively
  const selectedShapes = useValue(
    'selectedShapes',
    () => editor.getSelectedShapes(),
    [editor]
  )
  
  // Get camera state to recalculate position when zooming/panning
  const camera = useValue(
    'camera',
    () => editor.getCamera(),
    [editor]
  )
  
  // Get hovered shape (for measuring to other shapes)
  const hoveredShape = useValue(
    'hoveredShape',
    () => {
      const hoveredId = editor.getHoveredShapeId()
      return hoveredId ? editor.getShape(hoveredId) : null
    },
    [editor]
  )
  
  // Calculate spacing measurements
  const spacingData = useMemo(() => {
    if (selectedShapes.length !== 1 || !isOptionKeyPressed) return null
    
    const shape = selectedShapes[0]
    const shapeBounds = editor.getShapePageBounds(shape)
    if (!shapeBounds) return null
    
    // Get parent frame
    const parentId = shape.parentId
    const parent = editor.getShape(parentId)
    
    const result = {
      toParent: null,
      toSibling: null
    }
    
    // Check if parent is a frame (custom-frame or built-in frame)
    if (parent && (parent.type === 'custom-frame' || parent.type === 'frame')) {
      const parentBounds = editor.getShapePageBounds(parent)
      if (parentBounds) {
        // Calculate distances to parent frame edges
        result.toParent = {
          top: shapeBounds.y - parentBounds.y,
          right: (parentBounds.x + parentBounds.width) - (shapeBounds.x + shapeBounds.width),
          bottom: (parentBounds.y + parentBounds.height) - (shapeBounds.y + shapeBounds.height),
          left: shapeBounds.x - parentBounds.x,
          shapeBounds,
          parentBounds
        }
      }
    }
    
    // If hovering over a different shape in the same parent, show distance to that shape
    if (hoveredShape && hoveredShape.id !== shape.id && hoveredShape.parentId === shape.parentId) {
      const hoveredBounds = editor.getShapePageBounds(hoveredShape)
      if (hoveredBounds) {
        // Calculate distances between shapes
        const horizontalGap = hoveredBounds.x > shapeBounds.x + shapeBounds.width
          ? hoveredBounds.x - (shapeBounds.x + shapeBounds.width)
          : shapeBounds.x > hoveredBounds.x + hoveredBounds.width
            ? shapeBounds.x - (hoveredBounds.x + hoveredBounds.width)
            : null
            
        const verticalGap = hoveredBounds.y > shapeBounds.y + shapeBounds.height
          ? hoveredBounds.y - (shapeBounds.y + shapeBounds.height)
          : shapeBounds.y > hoveredBounds.y + hoveredBounds.height
            ? shapeBounds.y - (hoveredBounds.y + hoveredBounds.height)
            : null
        
        result.toSibling = {
          horizontal: horizontalGap,
          vertical: verticalGap,
          shapeBounds,
          hoveredBounds
        }
      }
    }
    
    return result
  }, [selectedShapes, isOptionKeyPressed, editor, hoveredShape])
  
  // Only show size indicator for single shape selection
  if (selectedShapes.length !== 1) return null
  
  const shape = selectedShapes[0]
  
  // Get shape bounds in page coordinates
  const bounds = editor.getShapePageBounds(shape)
  if (!bounds) return null
  
  // Convert page coordinates to screen coordinates
  const screenBottomCenter = editor.pageToScreen({ 
    x: bounds.x + bounds.width / 2, 
    y: bounds.y + bounds.height 
  })
  
  // Get dimensions
  const width = Math.round(bounds.width)
  const height = Math.round(bounds.height)
  
  // Use same gap as frame label (small fixed gap in screen pixels)
  const gapPx = 6
  
  // Render spacing measurements
  const renderSpacingMeasurements = () => {
    if (!spacingData) return null
    
    const elements = []
    
    // Measurements to parent frame
    if (spacingData.toParent) {
      const { top, right, bottom, left, shapeBounds, parentBounds } = spacingData.toParent
      
      // Top measurement
      if (top > 0) {
        const screenPos = editor.pageToScreen({
          x: shapeBounds.x + shapeBounds.width / 2,
          y: shapeBounds.y - top / 2
        })
        const lineStart = editor.pageToScreen({ x: shapeBounds.x + shapeBounds.width / 2, y: parentBounds.y })
        const lineEnd = editor.pageToScreen({ x: shapeBounds.x + shapeBounds.width / 2, y: shapeBounds.y })
        
        elements.push(
          <SpacingLine key="line-top" x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} orientation="vertical" />,
          <SpacingMeasurement key="top" x={screenPos.x} y={screenPos.y} value={top} orientation="vertical" />
        )
      }
      
      // Right measurement
      if (right > 0) {
        const screenPos = editor.pageToScreen({
          x: shapeBounds.x + shapeBounds.width + right / 2,
          y: shapeBounds.y + shapeBounds.height / 2
        })
        const lineStart = editor.pageToScreen({ x: shapeBounds.x + shapeBounds.width, y: shapeBounds.y + shapeBounds.height / 2 })
        const lineEnd = editor.pageToScreen({ x: parentBounds.x + parentBounds.width, y: shapeBounds.y + shapeBounds.height / 2 })
        
        elements.push(
          <SpacingLine key="line-right" x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} orientation="horizontal" />,
          <SpacingMeasurement key="right" x={screenPos.x} y={screenPos.y} value={right} orientation="horizontal" />
        )
      }
      
      // Bottom measurement
      if (bottom > 0) {
        const screenPos = editor.pageToScreen({
          x: shapeBounds.x + shapeBounds.width / 2,
          y: shapeBounds.y + shapeBounds.height + bottom / 2
        })
        const lineStart = editor.pageToScreen({ x: shapeBounds.x + shapeBounds.width / 2, y: shapeBounds.y + shapeBounds.height })
        const lineEnd = editor.pageToScreen({ x: shapeBounds.x + shapeBounds.width / 2, y: parentBounds.y + parentBounds.height })
        
        elements.push(
          <SpacingLine key="line-bottom" x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} orientation="vertical" />,
          <SpacingMeasurement key="bottom" x={screenPos.x} y={screenPos.y} value={bottom} orientation="vertical" />
        )
      }
      
      // Left measurement
      if (left > 0) {
        const screenPos = editor.pageToScreen({
          x: shapeBounds.x - left / 2,
          y: shapeBounds.y + shapeBounds.height / 2
        })
        const lineStart = editor.pageToScreen({ x: parentBounds.x, y: shapeBounds.y + shapeBounds.height / 2 })
        const lineEnd = editor.pageToScreen({ x: shapeBounds.x, y: shapeBounds.y + shapeBounds.height / 2 })
        
        elements.push(
          <SpacingLine key="line-left" x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} orientation="horizontal" />,
          <SpacingMeasurement key="left" x={screenPos.x} y={screenPos.y} value={left} orientation="horizontal" />
        )
      }
    }
    
    // Measurements to sibling shape
    if (spacingData.toSibling) {
      const { horizontal, vertical, shapeBounds, hoveredBounds } = spacingData.toSibling
      
      if (horizontal !== null && horizontal > 0) {
        // Horizontal gap between shapes
        const isHoveredOnRight = hoveredBounds.x > shapeBounds.x
        const gapStart = isHoveredOnRight 
          ? shapeBounds.x + shapeBounds.width 
          : hoveredBounds.x + hoveredBounds.width
        const gapEnd = isHoveredOnRight ? hoveredBounds.x : shapeBounds.x
        
        const centerY = Math.max(shapeBounds.y, hoveredBounds.y) + 
          (Math.min(shapeBounds.y + shapeBounds.height, hoveredBounds.y + hoveredBounds.height) - Math.max(shapeBounds.y, hoveredBounds.y)) / 2
        
        const screenPos = editor.pageToScreen({
          x: gapStart + horizontal / 2,
          y: centerY
        })
        const lineStart = editor.pageToScreen({ x: gapStart, y: centerY })
        const lineEnd = editor.pageToScreen({ x: gapEnd, y: centerY })
        
        elements.push(
          <SpacingLine key="line-sibling-h" x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} orientation="horizontal" />,
          <SpacingMeasurement key="sibling-h" x={screenPos.x} y={screenPos.y} value={horizontal} orientation="horizontal" />
        )
      }
      
      if (vertical !== null && vertical > 0) {
        // Vertical gap between shapes
        const isHoveredBelow = hoveredBounds.y > shapeBounds.y
        const gapStart = isHoveredBelow 
          ? shapeBounds.y + shapeBounds.height 
          : hoveredBounds.y + hoveredBounds.height
        const gapEnd = isHoveredBelow ? hoveredBounds.y : shapeBounds.y
        
        const centerX = Math.max(shapeBounds.x, hoveredBounds.x) + 
          (Math.min(shapeBounds.x + shapeBounds.width, hoveredBounds.x + hoveredBounds.width) - Math.max(shapeBounds.x, hoveredBounds.x)) / 2
        
        const screenPos = editor.pageToScreen({
          x: centerX,
          y: gapStart + vertical / 2
        })
        const lineStart = editor.pageToScreen({ x: centerX, y: gapStart })
        const lineEnd = editor.pageToScreen({ x: centerX, y: gapEnd })
        
        elements.push(
          <SpacingLine key="line-sibling-v" x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y} orientation="vertical" />,
          <SpacingMeasurement key="sibling-v" x={screenPos.x} y={screenPos.y} value={vertical} orientation="vertical" />
        )
      }
    }
    
    return elements
  }
  
  return createPortal(
    <>
      <div 
        className="shape-size-indicator"
        style={{
          position: 'fixed',
          left: screenBottomCenter.x,
          top: screenBottomCenter.y + gapPx,
          transform: 'translateX(-50%)',
          pointerEvents: 'none',
        }}
      >
        {width} × {height}
      </div>
      {renderSpacingMeasurements()}
    </>,
    document.body
  )
}

