import { useState, useRef, useEffect } from 'react'
import { useEditor } from 'tldraw'
import './ShapeTool.css'

export function ShapeTool() {
  const editor = useEditor()
  const [isOpen, setIsOpen] = useState(false)
  const [currentShape, setCurrentShape] = useState('rectangle')
  const dropdownRef = useRef(null)

  // All available shapes using custom shape tools
  const shapes = [
    { id: 'rectangle', label: 'Rectangle', customTool: 'custom-rectangle' },
    { id: 'ellipse', label: 'Circle', customTool: 'custom-circle' },
    { id: 'triangle', label: 'Triangle', customTool: 'custom-triangle' },
    { id: 'hexagon', label: 'Polygon', customTool: 'custom-polygon' },
    { id: 'line', label: 'Line', tool: 'line' },
  ]

  // Get other shapes (not the current one)
  const otherShapes = shapes.filter(s => s.id !== currentShape)
  const selectedShapeData = shapes.find(s => s.id === currentShape)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleShapeSelect = (shape) => {
    setCurrentShape(shape.id)
    setIsOpen(false)
    
    // Activate the appropriate tool
    if (shape.tool === 'line') {
      editor.setCurrentTool('line')
    } else if (shape.customTool) {
      // Use custom shape tool
      editor.setCurrentTool(shape.customTool)
    }
  }

  const handleCurrentShapeClick = () => {
    const currentShapeData = shapes.find(s => s.id === currentShape)
    if (!currentShapeData) return
    
    if (currentShapeData.tool === 'line') {
      editor.setCurrentTool('line')
    } else if (currentShapeData.customTool) {
      // Use custom shape tool
      editor.setCurrentTool(currentShapeData.customTool)
    }
  }

  return (
    <div className="shape-tool-container" ref={dropdownRef}>
      {/* Current shape button */}
      <button 
        className="shape-tool-button"
        onClick={handleCurrentShapeClick}
        title={selectedShapeData.label}
      >
        <div className="shape-tool-icon">
          {getShapeIcon(currentShape)}
        </div>
      </button>

      {/* Chevron button */}
      <button 
        className={`shape-tool-chevron ${isOpen ? 'shape-tool-chevron-open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="More shapes"
      >
        <svg width="10" height="6" viewBox="0 0 10 6" fill="currentColor">
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        </svg>
      </button>

      {/* Dropdown menu */}
      {isOpen && (
        <div className="shape-tool-dropdown">
          {otherShapes.map(shape => (
            <button
              key={shape.id}
              className="shape-tool-dropdown-item"
              onClick={() => handleShapeSelect(shape)}
              title={shape.label}
            >
              <div className="shape-tool-dropdown-icon">
                {getShapeIcon(shape.id)}
              </div>
              <span className="shape-tool-dropdown-label">{shape.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Helper function to render shape icons
function getShapeIcon(shapeId) {
  switch (shapeId) {
    case 'rectangle':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 7.8C3 6.11984 3 5.27976 3.32698 4.63803C3.6146 4.07354 4.07354 3.6146 4.63803 3.32698C5.27976 3 6.11984 3 7.8 3H16.2C17.8802 3 18.7202 3 19.362 3.32698C19.9265 3.6146 20.3854 4.07354 20.673 4.63803C21 5.27976 21 6.11984 21 7.8V16.2C21 17.8802 21 18.7202 20.673 19.362C20.3854 19.9265 19.9265 20.3854 19.362 20.673C18.7202 21 17.8802 21 16.2 21H7.8C6.11984 21 5.27976 21 4.63803 20.673C4.07354 20.3854 3.6146 19.9265 3.32698 19.362C3 18.7202 3 17.8802 3 16.2V7.8Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )
    case 'ellipse':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M11.9999 22C17.5228 22 21.9999 17.5229 21.9999 12C21.9999 6.47716 17.5228 2.00001 11.9999 2.00001C6.47709 2.00001 1.99994 6.47716 1.99994 12C1.99994 17.5229 6.47709 22 11.9999 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )
    case 'triangle':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M2.39019 18.0986L10.6151 3.89195C11.0696 3.10679 11.2969 2.71421 11.5935 2.58235C11.8521 2.46734 12.1474 2.46734 12.4061 2.58235C12.7026 2.71421 12.9299 3.10679 13.3844 3.89195L21.6093 18.0986C22.0655 18.8866 22.2936 19.2806 22.2599 19.6039C22.2305 19.886 22.0827 20.1423 21.8534 20.309C21.5904 20.5002 21.1352 20.5002 20.2246 20.5002H3.77487C2.86435 20.5002 2.40908 20.5002 2.14613 20.309C1.91677 20.1423 1.769 19.886 1.73959 19.6039C1.70588 19.2806 1.93398 18.8866 2.39019 18.0986Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )
    case 'diamond':
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M9 3 L15 9 L9 15 L3 9 Z" />
        </svg>
      )
    case 'hexagon':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M11.223 2.43177C11.5066 2.27421 11.6484 2.19543 11.7985 2.16454C11.9315 2.13721 12.0685 2.13721 12.2015 2.16454C12.3516 2.19543 12.4934 2.27421 12.777 2.43177L20.177 6.54288C20.4766 6.70928 20.6263 6.79248 20.7354 6.91082C20.8318 7.01551 20.9049 7.13959 20.9495 7.27477C21 7.42756 21 7.59889 21 7.94153V16.0586C21 16.4013 21 16.5726 20.9495 16.7254C20.9049 16.8606 20.8318 16.9847 20.7354 17.0893C20.6263 17.2077 20.4766 17.2909 20.177 17.4573L12.777 21.5684C12.4934 21.726 12.3516 21.8047 12.2015 21.8356C12.0685 21.863 11.9315 21.863 11.7985 21.8356C11.6484 21.8047 11.5066 21.726 11.223 21.5684L3.82297 17.4573C3.52345 17.2909 3.37369 17.2077 3.26463 17.0893C3.16816 16.9847 3.09515 16.8606 3.05048 16.7254C3 16.5726 3 16.4013 3 16.0586V7.94153C3 7.59889 3 7.42756 3.05048 7.27477C3.09515 7.13959 3.16816 7.01551 3.26463 6.91082C3.37369 6.79248 3.52345 6.70928 3.82297 6.54288L11.223 2.43177Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )
    case 'line':
      return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 15 L15 3" strokeLinecap="round" />
        </svg>
      )
    default:
      return null
  }
}
