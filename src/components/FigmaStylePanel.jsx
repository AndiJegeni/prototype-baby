import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useEditor, useValue, DefaultColorStyle } from 'tldraw'
import { useAuth } from '../contexts/AuthContext'
import './FigmaStylePanel.css'
import { ShaderPanel } from './ShaderPanel'
import { ShaderPresetModal } from './ShaderPanel/ShaderPresetModal'
import { ShaderCodeEditor } from './ShaderPanel/ShaderCodeEditor'
import { EffectsPanel } from './EffectsPanel'
import { TypographyPanel } from './TypographyPanel'
import { DEFAULT_SHADER_CONFIG, EFFECT_DEFAULTS, DEFAULT_TEXT_TYPOGRAPHY } from '../shapes/customShapeTypes'
import { getPreset, createDefaultUniforms } from '../shaders/presets'
import { findNearestWeight } from '../typography'

// Import icons
import AlignLeftIcon from '../icons/align left.svg'
import AlignCenterHIcon from '../icons/align horizontally centered.svg'
import AlignRightIcon from '../icons/align right.svg'
import AlignTopIcon from '../icons/align top.svg'
import AlignCenterVIcon from '../icons/align vertically centered.svg'
import AlignBottomIcon from '../icons/align bottom.svg'
import FlipHorizontalIcon from '../icons/flip horizontal.svg'
import FlipVerticalIcon from '../icons/flip vertical.svg'
import LinkIcon from '../icons/link-01.svg'
import LinkBrokenIcon from '../icons/link-broken-01.svg'
import GridIcon from '../icons/grid-02.svg'
import EyeIcon from '../icons/eye.svg'
import EyeOffIcon from '../icons/eye-off.svg'
import MinusIcon from '../icons/minus.svg'
import PlusIcon from '../icons/plus.svg'
import XIcon from '../icons/x.svg'
import RefreshIcon from '../icons/refresh-cw-01.svg'
import RotateIcon from '../icons/refresh-ccw-01.svg'
import CodeIcon from '../icons/code-square-02.svg'

// ===== COLOR UTILITIES =====
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 255, g: 255, b: 255 }
}

function rgbToHex(r, g, b) {
  return ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const d = max - min
  let h = 0, s = max === 0 ? 0 : d / max, v = max
  if (max !== min) {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      case b: h = (r - g) / d + 4; break
    }
    h /= 6
  }
  return { h: h * 360, s: s * 100, v: v * 100 }
}

function hsvToRgb(h, s, v) {
  h /= 360; s /= 100; v /= 100
  let r, g, b
  const i = Math.floor(h * 6)
  const f = h * 6 - i
  const p = v * (1 - s)
  const q = v * (1 - f * s)
  const t = v * (1 - (1 - f) * s)
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break
    case 1: r = q; g = v; b = p; break
    case 2: r = p; g = v; b = t; break
    case 3: r = p; g = q; b = v; break
    case 4: r = t; g = p; b = v; break
    case 5: r = v; g = p; b = q; break
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) }
}

// ===== COLOR PICKER COMPONENT =====
function ColorPicker({ color, opacity, onColorChange, onOpacityChange, onClose, showToggle = false, isGradientMode = false, onToggleMode, gradient, onAngleChange, onStopUpdate, onAddStop, onDeleteStop, onReverseGradient }) {
  const gradientRef = useRef(null)
  const hueRef = useRef(null)
  const opacityRef = useRef(null)
  const angleDialRef = useRef(null)
  const previewBarRef = useRef(null)
  
  const rgb = hexToRgb(color)
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b)
  
  const [hue, setHue] = useState(hsv.h)
  const [saturation, setSaturation] = useState(hsv.s)
  const [brightness, setBrightness] = useState(hsv.v)
  const [isDraggingGradient, setIsDraggingGradient] = useState(false)
  const [isDraggingHue, setIsDraggingHue] = useState(false)
  const [isDraggingOpacity, setIsDraggingOpacity] = useState(false)
  
  // Gradient-specific state
  const [selectedStopIndex, setSelectedStopIndex] = useState(0)
  const [isDraggingAngle, setIsDraggingAngle] = useState(false)
  const [isDraggingStop, setIsDraggingStop] = useState(false)
  const [draggingStopIndex, setDraggingStopIndex] = useState(null)
  const [editingStopColor, setEditingStopColor] = useState(false)

  // Eyedropper handler using native EyeDropper API
  const handleEyedropper = useCallback(async () => {
    if (!window.EyeDropper) {
      console.warn('EyeDropper API not supported in this browser')
      return
    }

    try {
      const eyeDropper = new window.EyeDropper()
      const result = await eyeDropper.open()
      // result.sRGBHex returns "#RRGGBB"
      const hexColor = result.sRGBHex.replace('#', '').toUpperCase()

      if (isGradientMode && editingStopColor && selectedStopIndex !== null) {
        // Update gradient stop color
        onStopUpdate(selectedStopIndex, { color: hexColor })
      } else {
        // Update solid color
        onColorChange(hexColor)
      }
    } catch (e) {
      // User cancelled the eyedropper
      console.log('Eyedropper cancelled')
    }
  }, [isGradientMode, editingStopColor, selectedStopIndex, onStopUpdate, onColorChange])
  
  // Default gradient
  const currentGradient = gradient || {
    type: 'linear',
    angle: 90,
    stops: [
      { color: 'D9D9D9', position: 0, opacity: 1 },
      { color: '737373', position: 1, opacity: 1 }
    ]
  }
  
  const selectedStop = currentGradient.stops[selectedStopIndex] || currentGradient.stops[0]
  
  // Update internal state when color prop changes
  useEffect(() => {
    if (!isGradientMode || !editingStopColor) {
      const rgb = hexToRgb(color)
      const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b)
      setHue(hsv.h)
      setSaturation(hsv.s)
      setBrightness(hsv.v)
    }
  }, [color, isGradientMode, editingStopColor])
  
  // Update color picker when selected stop changes in gradient mode
  useEffect(() => {
    if (isGradientMode && selectedStop && editingStopColor) {
      const rgb = hexToRgb(selectedStop.color)
      const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b)
      setHue(hsv.h)
      setSaturation(hsv.s)
      setBrightness(hsv.v)
    }
  }, [isGradientMode, selectedStopIndex, selectedStop?.color, editingStopColor])
  
  const updateColorFromHsv = useCallback((h, s, v) => {
    const { r, g, b } = hsvToRgb(h, s, v)
    const newHex = rgbToHex(r, g, b)
    if (isGradientMode && editingStopColor && onStopUpdate) {
      onStopUpdate(selectedStopIndex, { color: newHex })
    } else {
      onColorChange(newHex)
    }
  }, [onColorChange, isGradientMode, editingStopColor, onStopUpdate, selectedStopIndex])
  
  // Gradient picker handlers
  const handleGradientInteraction = useCallback((e) => {
    if (!gradientRef.current) return
    const rect = gradientRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    const newSat = x * 100
    const newBright = (1 - y) * 100
    setSaturation(newSat)
    setBrightness(newBright)
    updateColorFromHsv(hue, newSat, newBright)
  }, [hue, updateColorFromHsv])
  
  // Hue slider handlers
  const handleHueInteraction = useCallback((e) => {
    if (!hueRef.current) return
    const rect = hueRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const newHue = x * 360
    setHue(newHue)
    updateColorFromHsv(newHue, saturation, brightness)
  }, [saturation, brightness, updateColorFromHsv])
  
  // Opacity slider handlers
  const handleOpacityInteraction = useCallback((e) => {
    if (!opacityRef.current) return
    const rect = opacityRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onOpacityChange(Math.round(x * 100))
  }, [onOpacityChange])
  
  // Angle dial handler
  const handleAngleInteraction = useCallback((e) => {
    if (!angleDialRef.current || !onAngleChange) return
    const rect = angleDialRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI) + 90
    const normalizedAngle = ((angle % 360) + 360) % 360
    onAngleChange(Math.round(normalizedAngle))
  }, [onAngleChange])
  
  // Stop drag handler
  const handleStopDrag = useCallback((e, index) => {
    if (!previewBarRef.current || !onStopUpdate) return
    const rect = previewBarRef.current.getBoundingClientRect()
    const position = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onStopUpdate(index, { position })
  }, [onStopUpdate])
  
  // Mouse event handlers
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDraggingGradient) handleGradientInteraction(e)
      else if (isDraggingHue) handleHueInteraction(e)
      else if (isDraggingOpacity) handleOpacityInteraction(e)
      else if (isDraggingAngle) handleAngleInteraction(e)
      else if (isDraggingStop && draggingStopIndex !== null) handleStopDrag(e, draggingStopIndex)
    }
    const handleMouseUp = () => {
      setIsDraggingGradient(false)
      setIsDraggingHue(false)
      setIsDraggingOpacity(false)
      setIsDraggingAngle(false)
      setIsDraggingStop(false)
      setDraggingStopIndex(null)
    }
    if (isDraggingGradient || isDraggingHue || isDraggingOpacity || isDraggingAngle || isDraggingStop) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDraggingGradient, isDraggingHue, isDraggingOpacity, isDraggingAngle, isDraggingStop, draggingStopIndex, handleGradientInteraction, handleHueInteraction, handleOpacityInteraction, handleAngleInteraction, handleStopDrag])
  
  const currentRgb = hsvToRgb(hue, saturation, brightness)
  const hueColor = `hsl(${hue}, 100%, 50%)`
  
  // Generate CSS gradient for preview
  const gradientCSS = isGradientMode ? `linear-gradient(90deg, ${currentGradient.stops
    .map(stop => {
      const stopOpacity = stop.opacity ?? 1
      const rgb = hexToRgb(stop.color)
      return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${stopOpacity}) ${stop.position * 100}%`
    })
    .join(', ')})` : ''
  
  // Handle clicking on preview bar to add stop
  const handlePreviewBarClick = useCallback((e) => {
    if (isDraggingStop || !onAddStop) return
    if (!previewBarRef.current) return
    const rect = previewBarRef.current.getBoundingClientRect()
    const position = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    
    // Find surrounding stops to interpolate color
    const sortedStops = [...currentGradient.stops].sort((a, b) => a.position - b.position)
    let beforeStop = sortedStops[0]
    let afterStop = sortedStops[sortedStops.length - 1]
    
    for (let i = 0; i < sortedStops.length - 1; i++) {
      if (sortedStops[i].position <= position && sortedStops[i + 1].position >= position) {
        beforeStop = sortedStops[i]
        afterStop = sortedStops[i + 1]
        break
      }
    }
    
    // Interpolate color
    const t = (position - beforeStop.position) / (afterStop.position - beforeStop.position || 1)
    const beforeRgb = hexToRgb(beforeStop.color)
    const afterRgb = hexToRgb(afterStop.color)
    const newColor = rgbToHex(
      Math.round(beforeRgb.r + (afterRgb.r - beforeRgb.r) * t),
      Math.round(beforeRgb.g + (afterRgb.g - beforeRgb.g) * t),
      Math.round(beforeRgb.b + (afterRgb.b - beforeRgb.b) * t)
    )
    
    onAddStop(position, newColor)
    setSelectedStopIndex(currentGradient.stops.length)
  }, [currentGradient.stops, onAddStop, isDraggingStop])
  
  return (
    <div className="color-picker-panel" onMouseDown={(e) => e.stopPropagation()}>
      <div className="color-picker-header">
        {/* Fill type toggle */}
        {showToggle && (
          <div className="color-picker-toggle">
            <button 
              className={`color-picker-toggle-btn ${!isGradientMode ? 'active' : ''}`}
              onClick={(e) => { e.stopPropagation(); onToggleMode?.(false); setEditingStopColor(false) }}
              title="Solid fill"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="12" height="12" rx="2" fill="currentColor"/>
              </svg>
            </button>
            <button 
              className={`color-picker-toggle-btn ${isGradientMode ? 'active' : ''}`}
              onClick={(e) => { e.stopPropagation(); onToggleMode?.(true) }}
              title="Gradient fill"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <defs>
                  <linearGradient id="toggleGradIcon" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#666"/>
                    <stop offset="100%" stopColor="#fff"/>
                  </linearGradient>
                </defs>
                <rect x="2" y="2" width="12" height="12" rx="2" fill="url(#toggleGradIcon)"/>
              </svg>
            </button>
          </div>
        )}
        <button className="color-picker-close" onClick={onClose}>
          <img src={XIcon} alt="Close" width="14" height="14" />
        </button>
      </div>
      
      {/* SOLID COLOR MODE */}
      {!isGradientMode && (
        <>
          {/* Saturation/Brightness Gradient */}
          <div 
            ref={gradientRef}
            className="color-picker-gradient"
            style={{ backgroundColor: hueColor }}
            onMouseDown={(e) => { setIsDraggingGradient(true); handleGradientInteraction(e) }}
          >
            <div className="color-picker-gradient-white" />
            <div className="color-picker-gradient-black" />
            <div 
              className="color-picker-cursor"
              style={{ 
                left: `${saturation}%`, 
                top: `${100 - brightness}%`,
                backgroundColor: `#${color}`
              }}
            />
          </div>
          
          {/* Hue Slider */}
          <div className="color-picker-slider-row">
            <button className="color-picker-eyedropper" title="Eyedropper" onClick={handleEyedropper}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M20.71 5.63L18.37 3.29C18 2.9 17.35 2.9 16.96 3.29L13.84 6.41L11.5 4.07L10.08 5.49L11.5 6.91L4.5 13.91V19.5H10.09L17.09 12.5L18.51 13.92L19.93 12.5L17.59 10.16L20.71 7.04C21.1 6.65 21.1 6.02 20.71 5.63ZM9.27 17.5H6.5V14.73L13.84 7.39L16.61 10.16L9.27 17.5Z" fill="currentColor"/></svg>
            </button>
            <div
              ref={hueRef}
              className="color-picker-hue-slider"
              onMouseDown={(e) => { setIsDraggingHue(true); handleHueInteraction(e) }}
            >
              <div
                className="color-picker-slider-thumb"
                style={{ left: `${(hue / 360) * 100}%` }}
              />
            </div>
          </div>

          {/* RGB Inputs */}
          <div className="color-picker-inputs">
            <div className="color-picker-mode">
              <span>RGB</span>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            </div>
            <input 
              type="number" 
              className="color-picker-input" 
              value={currentRgb.r}
              min="0" max="255"
              onChange={(e) => {
                const r = Math.max(0, Math.min(255, parseInt(e.target.value) || 0))
                onColorChange(rgbToHex(r, currentRgb.g, currentRgb.b))
              }}
              onFocus={(e) => e.target.select()}
            />
            <input 
              type="number" 
              className="color-picker-input" 
              value={currentRgb.g}
              min="0" max="255"
              onChange={(e) => {
                const g = Math.max(0, Math.min(255, parseInt(e.target.value) || 0))
                onColorChange(rgbToHex(currentRgb.r, g, currentRgb.b))
              }}
              onFocus={(e) => e.target.select()}
            />
            <input 
              type="number" 
              className="color-picker-input" 
              value={currentRgb.b}
              min="0" max="255"
              onChange={(e) => {
                const b = Math.max(0, Math.min(255, parseInt(e.target.value) || 0))
                onColorChange(rgbToHex(currentRgb.r, currentRgb.g, b))
              }}
              onFocus={(e) => e.target.select()}
            />
            <input 
              type="number" 
              className="color-picker-input" 
              value={opacity}
              min="0" max="100"
              onChange={(e) => onOpacityChange(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
              onFocus={(e) => e.target.select()}
            />
            <span className="color-picker-percent">%</span>
          </div>
        </>
      )}
      
      {/* GRADIENT MODE */}
      {isGradientMode && (
        <>
          {/* Color picker for selected stop */}
          {editingStopColor && (
            <>
              <div 
                ref={gradientRef}
                className="color-picker-gradient"
                style={{ backgroundColor: hueColor }}
                onMouseDown={(e) => { setIsDraggingGradient(true); handleGradientInteraction(e) }}
              >
                <div className="color-picker-gradient-white" />
                <div className="color-picker-gradient-black" />
                <div 
                  className="color-picker-cursor"
                  style={{ 
                    left: `${saturation}%`, 
                    top: `${100 - brightness}%`,
                    backgroundColor: `#${selectedStop?.color || 'FFFFFF'}`
                  }}
                />
              </div>
              
              <div className="color-picker-slider-row">
                <button className="color-picker-eyedropper" title="Eyedropper" onClick={handleEyedropper}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M20.71 5.63L18.37 3.29C18 2.9 17.35 2.9 16.96 3.29L13.84 6.41L11.5 4.07L10.08 5.49L11.5 6.91L4.5 13.91V19.5H10.09L17.09 12.5L18.51 13.92L19.93 12.5L17.59 10.16L20.71 7.04C21.1 6.65 21.1 6.02 20.71 5.63ZM9.27 17.5H6.5V14.73L13.84 7.39L16.61 10.16L9.27 17.5Z" fill="currentColor"/></svg>
                </button>
                <div
                  ref={hueRef}
                  className="color-picker-hue-slider"
                  onMouseDown={(e) => { setIsDraggingHue(true); handleHueInteraction(e) }}
                >
                  <div
                    className="color-picker-slider-thumb"
                    style={{ left: `${(hue / 360) * 100}%` }}
                  />
                </div>
              </div>
            </>
          )}
          
          {/* Gradient Preview Bar */}
          <div 
            className="gradient-preview-container"
            ref={previewBarRef}
            onClick={handlePreviewBarClick}
          >
            <div 
              className="gradient-preview-bar"
              style={{ background: gradientCSS }}
            />
            {currentGradient.stops.map((stop, index) => (
              <div
                key={index}
                className={`gradient-stop-marker ${selectedStopIndex === index ? 'selected' : ''}`}
                style={{ 
                  left: `${stop.position * 100}%`,
                  backgroundColor: `#${stop.color}`
                }}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  setSelectedStopIndex(index)
                  setIsDraggingStop(true)
                  setDraggingStopIndex(index)
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedStopIndex(index)
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  setSelectedStopIndex(index)
                  setEditingStopColor(true)
                }}
              />
            ))}
          </div>
          
          {/* Angle Control */}
          <div className="gradient-angle-row">
            <span className="gradient-angle-label">Angle</span>
            <div className="gradient-angle-controls">
              <div 
                className="gradient-angle-dial"
                ref={angleDialRef}
                onMouseDown={(e) => { setIsDraggingAngle(true); handleAngleInteraction(e) }}
              >
                <div 
                  className="gradient-angle-indicator"
                  style={{ transform: `rotate(${currentGradient.angle}deg)` }}
                />
              </div>
              <input
                type="number"
                className="gradient-angle-input"
                value={Math.round(currentGradient.angle)}
                onChange={(e) => onAngleChange?.(parseFloat(e.target.value) || 0)}
                min="0"
                max="360"
              />
              <span className="gradient-angle-unit">°</span>
            </div>
          </div>
          
          {/* Stops Section */}
          <div className="gradient-stops-section">
            <div className="gradient-stops-header">
              <span>Stops</span>
              <button 
                className="gradient-add-stop-btn"
                onClick={() => {
                  const midColor = currentGradient.stops[0]?.color || 'FFFFFF'
                  onAddStop?.(0.5, midColor)
                }}
                title="Add stop"
              >
                <img src={PlusIcon} alt="Add stop" width="14" height="14" />
              </button>
            </div>
            
            <div className="gradient-stops-list">
              {currentGradient.stops.map((stop, index) => (
                <div 
                  key={index} 
                  className={`gradient-stop-item ${selectedStopIndex === index ? 'selected' : ''}`}
                  onClick={() => setSelectedStopIndex(index)}
                >
                  <div className="gradient-stop-position">
                    <input
                      type="number"
                      value={Math.round(stop.position * 100)}
                      onChange={(e) => onStopUpdate?.(index, { position: (parseFloat(e.target.value) || 0) / 100 })}
                      min="0"
                      max="100"
                    />
                    <span>%</span>
                  </div>
                  <button 
                    className="gradient-stop-color"
                    style={{ backgroundColor: `#${stop.color}` }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedStopIndex(index)
                      setEditingStopColor(!editingStopColor || selectedStopIndex !== index)
                    }}
                  />
                  <input
                    type="text"
                    className="gradient-stop-hex"
                    value={stop.color}
                    onChange={(e) => onStopUpdate?.(index, { color: e.target.value.replace('#', '').toUpperCase() })}
                  />
                  <div className="gradient-stop-opacity">
                    <input
                      type="number"
                      value={Math.round((stop.opacity ?? 1) * 100)}
                      onChange={(e) => onStopUpdate?.(index, { opacity: (parseFloat(e.target.value) || 0) / 100 })}
                      min="0"
                      max="100"
                    />
                    <span>%</span>
                  </div>
                  <button 
                    className="gradient-stop-delete"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (currentGradient.stops.length > 2) {
                        onDeleteStop?.(index)
                        if (selectedStopIndex >= index && selectedStopIndex > 0) {
                          setSelectedStopIndex(selectedStopIndex - 1)
                        }
                      }
                    }}
                    disabled={currentGradient.stops.length <= 2}
                    title={currentGradient.stops.length <= 2 ? "Minimum 2 stops required" : "Delete stop"}
                  >
                    <img src={MinusIcon} alt="Delete" width="12" height="12" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ===== SHAPE NAME HELPER =====
function getShapeName(shape) {
  if (!shape) return 'Unknown'
  if (shape.type === 'custom-frame' || shape.type === 'frame') return shape.props?.name || 'Frame'
  if (shape.type === 'html') return 'HTML Component'
  if (shape.type === 'custom-rectangle') return 'Rectangle'
  if (shape.type === 'custom-circle') return 'Circle'
  if (shape.type === 'custom-triangle') return 'Triangle'
  if (shape.type === 'custom-polygon') return 'Polygon'
  if (shape.type === 'geo') {
    const geoNames = {
      'rectangle': 'Rectangle', 'ellipse': 'Ellipse', 'triangle': 'Triangle',
      'diamond': 'Diamond', 'pentagon': 'Pentagon', 'hexagon': 'Hexagon',
      'star': 'Star', 'cloud': 'Cloud', 'heart': 'Heart',
    }
    return geoNames[shape.props?.geo] || 'Shape'
  }
  if (shape.type === 'text') return 'Text'
  if (shape.type === 'draw') return 'Drawing'
  if (shape.type === 'arrow') return 'Arrow'
  if (shape.type === 'note') return 'Sticky Note'
  if (shape.type === 'image') return 'Image'
  return shape.type.charAt(0).toUpperCase() + shape.type.slice(1)
}

// ===== BLEND MODE OPTIONS =====
const BLEND_MODE_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'color-burn', label: 'Color Burn' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
]

// Check if shape is a custom shape with full styling support
function isCustomShape(shape) {
  return ['custom-rectangle', 'custom-circle', 'custom-triangle', 'custom-polygon', 'custom-text'].includes(shape?.type)
}

// ===== FONT OPTIONS =====
const FONT_OPTIONS = [
  'Inter',
  'DM Sans',
  'Arial',
  'Helvetica',
  'Georgia',
  'Times New Roman',
  'Roboto',
  'Open Sans',
  'Lato',
  'Montserrat',
  'Poppins',
  'SF Pro Display',
  'Plus Jakarta Sans',
  'Manrope',
  'Space Grotesk',
  'system-ui',
]

const FONT_WEIGHT_OPTIONS = [
  { value: '100', label: 'Thin' },
  { value: '200', label: 'Extra Light' },
  { value: '300', label: 'Light' },
  { value: '400', label: 'Regular' },
  { value: '500', label: 'Medium' },
  { value: '600', label: 'Semi Bold' },
  { value: '700', label: 'Bold' },
  { value: '800', label: 'Extra Bold' },
  { value: '900', label: 'Black' },
]

// ===== TLDRAW TEXT OPTIONS (Basic) =====
const TLDRAW_FONT_OPTIONS = [
  { value: 'draw', label: 'Draw' },
  { value: 'sans', label: 'Sans' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Mono' },
]

const TLDRAW_SIZE_OPTIONS = [
  { value: 's', label: 'Small' },
  { value: 'm', label: 'Medium' },
  { value: 'l', label: 'Large' },
  { value: 'xl', label: 'Extra Large' },
]

const TLDRAW_ALIGN_OPTIONS = [
  { value: 'start', label: 'Left' },
  { value: 'middle', label: 'Middle' },
  { value: 'end', label: 'Right' },
]

// Parse font family from computed style (removes quotes and fallbacks)
function parseFontFamily(fontFamily) {
  if (!fontFamily) return 'Inter'
  // Get first font in the stack
  const first = fontFamily.split(',')[0].trim()
  // Remove quotes
  return first.replace(/['"]/g, '')
}

// Parse font size from computed style (removes 'px')
function parseFontSize(fontSize) {
  if (!fontSize) return 16
  return parseFloat(fontSize) || 16
}

// Parse font weight (handles both numeric and named weights)
function parseFontWeight(fontWeight) {
  if (!fontWeight) return '400'
  // If it's already a number string, return it
  if (/^\d+$/.test(fontWeight)) return fontWeight
  // Map named weights to numbers
  const weightMap = {
    'normal': '400',
    'bold': '700',
    'lighter': '300',
    'bolder': '700',
  }
  return weightMap[fontWeight.toLowerCase()] || '400'
}

// ===== MAIN COMPONENT =====
export function FigmaStylePanel({ sidebarWidth = 0, isCodeEditorOpen = false, stateRef = null }) {
  const editor = useEditor()
  const { user } = useAuth()
  
  // Local state for iframe element - updated via event listener to avoid triggering parent useMemo
  const [selectedIframeElement, setSelectedIframeElement] = useState(() => {
    // Initialize from stateRef if available
    const ctx = stateRef?.current?.selectedElementsContext
    return ctx && ctx.length > 0 ? ctx[ctx.length - 1] : null
  })
  
  // Local state for edit queue - updated via event listener
  const [editCount, setEditCount] = useState(() => stateRef?.current?.editQueue?.length || 0)
  const [isApplying, setIsApplying] = useState(false)
  
  // Listen for iframe selection changes
  useEffect(() => {
    const handleSelectionChange = () => {
      const ctx = stateRef?.current?.selectedElementsContext
      const element = ctx && ctx.length > 0 ? ctx[ctx.length - 1] : null
      setSelectedIframeElement(element)
    }
    
    window.addEventListener('iframe-selection-changed', handleSelectionChange)
    return () => window.removeEventListener('iframe-selection-changed', handleSelectionChange)
  }, [stateRef])
  
  // Listen for edit queue changes
  useEffect(() => {
    const handleEditQueueChange = () => {
      setEditCount(stateRef?.current?.editQueue?.length || 0)
    }
    
    window.addEventListener('edit-queue-changed', handleEditQueueChange)
    return () => window.removeEventListener('edit-queue-changed', handleEditQueueChange)
  }, [stateRef])
  
  const hasEdits = editCount > 0
  
  const handleUndoEdits = () => {
    stateRef?.current?.clearEdits?.()
  }

  const handleApply = async () => {
    const applyEdits = stateRef?.current?.applyEdits
    if (!applyEdits || isApplying) return
    setIsApplying(true)
    try {
      await applyEdits()
    } catch (error) {
      console.error('Error applying edits:', error)
    } finally {
      setIsApplying(false)
    }
  }
  
  // Get functions from stateRef (stable references)
  const onAddEdit = stateRef?.current?.addEdit
  const onStoreOriginalValue = stateRef?.current?.storeOriginalValue
  
  // Local state for iframe element edits (to make inputs controlled)
  const [iframeEditedValues, setIframeEditedValues] = useState({})
  
  // Track which original values have been stored
  const storedOriginals = useRef(new Set())
  
  const [isEditingName, setIsEditingName] = useState(false)
  const [editedName, setEditedName] = useState('')
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showStrokeColorPicker, setShowStrokeColorPicker] = useState(false)
  const [strokeExpanded, setStrokeExpanded] = useState(true) // Default open for custom shapes
  const [effectsSectionExpanded, setEffectsSectionExpanded] = useState(false) // Effects section collapsed by default
  const [showShaderPresetModal, setShowShaderPresetModal] = useState(false)
  const [showShaderCodeEditor, setShowShaderCodeEditor] = useState(false)
  const [activeShaderColorIndex, setActiveShaderColorIndex] = useState(null)
  const [gradientExpanded, setGradientExpanded] = useState(false)
  const [blendModeExpanded, setBlendModeExpanded] = useState(false)
  const [fontDropdownOpen, setFontDropdownOpen] = useState(false)
  const [fontSearchQuery, setFontSearchQuery] = useState('')
  const fontSearchInputRef = useRef(null)
  const [weightDropdownOpen, setWeightDropdownOpen] = useState(false)
  const [blendModeDropdownOpen, setBlendModeDropdownOpen] = useState(false)
  const [tldrawFontDropdownOpen, setTldrawFontDropdownOpen] = useState(false)
  const [tldrawSizeDropdownOpen, setTldrawSizeDropdownOpen] = useState(false)
  const fontDropdownButtonRef = useRef(null)
  const [fontDropdownPosition, setFontDropdownPosition] = useState({ top: 0, right: 0 })

  // Aspect ratio lock state
  const [isAspectRatioLocked, setIsAspectRatioLocked] = useState(false)
  const [aspectRatio, setAspectRatio] = useState(1)
  const [isIframeAspectRatioLocked, setIsIframeAspectRatioLocked] = useState(false)
  const [iframeAspectRatio, setIframeAspectRatio] = useState(1)
  
  // Tab state for iframe element panel
  const [activeTab, setActiveTab] = useState('design') // 'design' | 'css'
  const [cssSearchQuery, setCssSearchQuery] = useState('')
  
  const selectedShapes = useValue('selectedShapes', () => editor?.getSelectedShapes() || [], [editor])
  const firstShape = selectedShapes[0]
  const hasSelection = selectedShapes.length > 0
  
  // Check if we have an iframe element selection
  const hasIframeSelection = selectedIframeElement !== null
  
  const shapeBounds = useValue('shapeBounds', () => {
    if (!firstShape) return null
    return editor?.getShapePageBounds(firstShape.id)
  }, [editor, firstShape?.id])
  
  const shapeX = Math.round(shapeBounds?.x || firstShape?.x || 0)
  const shapeY = Math.round(shapeBounds?.y || firstShape?.y || 0)
  const shapeW = Math.round(shapeBounds?.w || firstShape?.props?.w || 0)
  const shapeH = Math.round(shapeBounds?.h || firstShape?.props?.h || 0)
  const shapeRotation = Math.round((firstShape?.rotation || 0) * (180 / Math.PI))
  
  const fillColor = useValue('fillColor', () => {
    if (!editor || !firstShape) return 'FFFFFF'
    // Read fresh shape data from the store
    const shape = editor.getShape(firstShape.id)
    if (!shape) return 'FFFFFF'
    if (shape.meta?.fillColor) return shape.meta.fillColor
    // Map tldraw color names to hex values (all 13 predefined colors)
    const colorMap = {
      'black': '1D1D1D', 'grey': '9FA8B2',
      'blue': '4465E9', 'light-blue': '4BA1F1',
      'red': 'E03131', 'light-red': 'F87777',
      'green': '099268', 'light-green': '4CB05E',
      'yellow': 'F1AC4B', 'orange': 'E16919',
      'violet': 'AE3EC9', 'light-violet': 'E085F4',
      'white': 'FFFFFF',
    }
    return colorMap[shape.props?.color] || 'FFFFFF'
  }, [editor, firstShape?.id])
  
  const shapeOpacity = useValue('shapeOpacity', () => {
    if (!editor || !firstShape) return 100
    const shape = editor.getShape(firstShape.id)
    if (!shape) return 100
    return Math.round((shape.opacity ?? 1) * 100)
  }, [editor, firstShape?.id])
  
  const fillOpacity = useValue('fillOpacity', () => {
    if (!editor || !firstShape) return 100
    // Read fresh shape data from the store
    const shape = editor.getShape(firstShape.id)
    if (!shape) return 100
    return Math.round((shape.meta?.fillOpacity ?? 1) * 100)
  }, [editor, firstShape?.id])
  
  // Stroke properties for custom shapes
  const strokeColor = useValue('strokeColor', () => {
    if (!editor || !firstShape) return '000000'
    const shape = editor.getShape(firstShape.id)
    if (!shape) return '000000'
    return shape.meta?.strokeColor || '000000'
  }, [editor, firstShape?.id])
  
  const strokeWeight = useValue('strokeWeight', () => {
    if (!editor || !firstShape) return 0
    const shape = editor.getShape(firstShape.id)
    if (!shape) return 0
    return shape.meta?.strokeWeight ?? 0
  }, [editor, firstShape?.id])
  
  const strokeOpacity = useValue('strokeOpacity', () => {
    if (!editor || !firstShape) return 100
    const shape = editor.getShape(firstShape.id)
    if (!shape) return 100
    return Math.round((shape.meta?.strokeOpacity ?? 1) * 100)
  }, [editor, firstShape?.id])
  
  // Corner radius for rectangles
  const cornerRadius = useValue('cornerRadius', () => {
    if (!editor || !firstShape) return 0
    const shape = editor.getShape(firstShape.id)
    if (!shape) return 0
    return shape.meta?.cornerRadius ?? 0
  }, [editor, firstShape?.id])
  
  // Gradient
  const gradient = useValue('gradient', () => {
    if (!editor || !firstShape) return null
    const shape = editor.getShape(firstShape.id)
    return shape?.meta?.gradient || null
  }, [editor, firstShape?.id])
  
  // Blend mode
  const blendMode = useValue('blendMode', () => {
    if (!editor || !firstShape) return 'normal'
    const shape = editor.getShape(firstShape.id)
    if (!shape) return 'normal'
    return shape.meta?.blendMode || 'normal'
  }, [editor, firstShape?.id])

  // Shader config
  const shader = useValue('shader', () => {
    if (!editor || !firstShape) return null
    const shape = editor.getShape(firstShape.id)
    return shape?.meta?.shader || null
  }, [editor, firstShape?.id])

  // Effects config
  const effects = useValue('effects', () => {
    if (!editor || !firstShape) return []
    const shape = editor.getShape(firstShape.id)
    return shape?.meta?.effects || []
  }, [editor, firstShape?.id])

  // Check if the selected shape is a custom shape with full styling support
  const isCustomShapeSelected = isCustomShape(firstShape)
  const isRectangleShape = firstShape?.type === 'custom-rectangle'
  const isTextShape = firstShape?.type === 'text' || firstShape?.type === 'custom-text'
  const isCustomTextShape = firstShape?.type === 'custom-text'

  const selectionName = hasSelection ? getShapeName(firstShape) : 'No Selection'
  const canRename = selectedShapes.length === 1 && (firstShape?.type === 'custom-frame' || firstShape?.type === 'frame')
  
  const handleNameDoubleClick = useCallback(() => {
    if (canRename && firstShape) {
      setEditedName(firstShape.props?.name || 'Frame')
      setIsEditingName(true)
    }
  }, [canRename, firstShape])
  
  const handleNameSubmit = useCallback(() => {
    if (editor && firstShape && editedName.trim()) {
      editor.updateShape({ id: firstShape.id, type: firstShape.type, props: { ...firstShape.props, name: editedName.trim() } })
    }
    setIsEditingName(false)
  }, [editor, firstShape, editedName])
  
  const updatePosition = useCallback((axis, value) => {
    if (!editor || !firstShape) return
    const numValue = parseFloat(value) || 0
    const bounds = editor.getShapePageBounds(firstShape.id)
    if (!bounds) return
    const delta = axis === 'x' ? numValue - bounds.x : numValue - bounds.y
    editor.updateShape({ id: firstShape.id, [axis === 'x' ? 'x' : 'y']: firstShape[axis === 'x' ? 'x' : 'y'] + delta })
  }, [editor, firstShape])
  
  const updateSize = useCallback((dim, value) => {
    if (!editor || !firstShape || !firstShape.props?.w) return
    const numValue = parseFloat(value) || 0
    if (numValue <= 0) return
    
    if (isAspectRatioLocked && aspectRatio > 0) {
      // Maintain aspect ratio
      if (dim === 'w') {
        const newH = numValue / aspectRatio
        editor.updateShape({ id: firstShape.id, type: firstShape.type, props: { ...firstShape.props, w: numValue, h: newH } })
      } else {
        const newW = numValue * aspectRatio
        editor.updateShape({ id: firstShape.id, type: firstShape.type, props: { ...firstShape.props, w: newW, h: numValue } })
      }
    } else {
      editor.updateShape({ id: firstShape.id, type: firstShape.type, props: { ...firstShape.props, [dim]: numValue } })
    }
  }, [editor, firstShape, isAspectRatioLocked, aspectRatio])
  
  const toggleAspectRatioLock = useCallback(() => {
    if (!editor || !firstShape) return
    
    const newLockState = !isAspectRatioLocked
    const newAspectRatio = (newLockState && shapeW > 0 && shapeH > 0) ? shapeW / shapeH : aspectRatio
    
    // Store in shape meta so resize handlers can access it
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type,
      meta: { 
        ...firstShape.meta, 
        aspectRatioLocked: newLockState,
        aspectRatio: newAspectRatio
      } 
    })
    
    setIsAspectRatioLocked(newLockState)
    if (newLockState) {
      setAspectRatio(newAspectRatio)
    }
  }, [editor, firstShape, isAspectRatioLocked, shapeW, shapeH, aspectRatio])
  
  const updateRotation = useCallback((value) => {
    if (!editor || !firstShape) return
    editor.updateShape({ id: firstShape.id, rotation: (parseFloat(value) || 0) * (Math.PI / 180) })
  }, [editor, firstShape])
  
  const updateFillColor = useCallback((hexColor) => {
    if (!editor || !firstShape) return
    const cleanHex = hexColor.replace('#', '').toUpperCase()

    // Map hex colors to tldraw's predefined color names
    const hexToTldrawColor = (hex) => {
      const colorMap = {
        // Black shades
        '000000': 'black', '1A1A1A': 'black', '1D1D1D': 'black', '2C2C2C': 'black',
        // Grey shades
        '9CA3AF': 'grey', '9FA8B2': 'grey', '808080': 'grey', '666666': 'grey',
        // Blue shades
        '3B82F6': 'blue', '4465E9': 'blue', '0000FF': 'blue',
        '4BA1F1': 'light-blue', '4DABF7': 'light-blue', '87CEEB': 'light-blue',
        // Red shades
        'EF4444': 'red', 'E03131': 'red', 'FF0000': 'red',
        'F87777': 'light-red', 'FF8787': 'light-red',
        // Green shades
        '22C55E': 'green', '099268': 'green', '00FF00': 'green',
        '4CB05E': 'light-green', '40C057': 'light-green',
        // Yellow/Orange shades
        'FBBF24': 'yellow', 'F1AC4B': 'yellow', 'FFC034': 'yellow', 'FFFF00': 'yellow',
        'F97316': 'orange', 'E16919': 'orange', 'F76707': 'orange', 'FFA500': 'orange',
        // Violet shades
        '8B5CF6': 'violet', 'AE3EC9': 'violet', '800080': 'violet',
        'E085F4': 'light-violet', 'E599F7': 'light-violet',
        // White
        'FFFFFF': 'white', 'FFF': 'white',
      }
      return colorMap[hex.toUpperCase()] || 'white'
    }

    // For custom shapes and frames, store in meta
    if (isCustomShape(firstShape) || firstShape.type === 'custom-frame' || firstShape.type === 'frame') {
      editor.updateShape({
        id: firstShape.id,
        type: firstShape.type,
        meta: { ...firstShape.meta, fillColor: cleanHex }
      })
    }
    // For text shapes, use tldraw's color system
    else if (firstShape.type === 'text') {
      const tldrawColor = hexToTldrawColor(cleanHex)
      editor.setStyleForSelectedShapes(DefaultColorStyle, tldrawColor)
    }
    // For geo shapes (tldraw default shapes), update tldraw's color prop and ensure 'semi' fill
    else if (firstShape.type === 'geo') {
      const tldrawColor = hexToTldrawColor(cleanHex)

      editor.updateShapes([{
        id: firstShape.id,
        type: firstShape.type,
        props: {
          ...firstShape.props,
          color: tldrawColor,
          fill: 'semi'
        },
        meta: { ...firstShape.meta, fillColor: cleanHex }
      }])
    }
    // For other shape types, store in meta
    else {
      editor.updateShape({
        id: firstShape.id,
        type: firstShape.type,
        meta: { ...firstShape.meta, fillColor: cleanHex }
      })
    }
  }, [editor, firstShape])
  
  const updateShapeOpacity = useCallback((value) => {
    if (!editor || !firstShape) return
    editor.updateShape({ id: firstShape.id, type: firstShape.type, opacity: Math.max(0, Math.min(100, parseFloat(value) || 0)) / 100 })
  }, [editor, firstShape])
  
  const updateFillOpacity = useCallback((value) => {
    if (!editor || !firstShape) return
    editor.updateShape({ id: firstShape.id, type: firstShape.type, meta: { ...firstShape.meta, fillOpacity: Math.max(0, Math.min(100, parseFloat(value) || 0)) / 100 } })
  }, [editor, firstShape])
  
  // Stroke update functions
  const updateStrokeColor = useCallback((hexColor) => {
    if (!editor || !firstShape) return
    const cleanHex = hexColor.replace('#', '').toUpperCase()
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { ...firstShape.meta, strokeColor: cleanHex } 
    })
  }, [editor, firstShape])
  
  const updateStrokeWeight = useCallback((value) => {
    if (!editor || !firstShape) return
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { ...firstShape.meta, strokeWeight: Math.max(0, parseFloat(value) || 0) } 
    })
  }, [editor, firstShape])
  
  const updateStrokeOpacity = useCallback((value) => {
    if (!editor || !firstShape) return
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { ...firstShape.meta, strokeOpacity: Math.max(0, Math.min(100, parseFloat(value) || 0)) / 100 } 
    })
  }, [editor, firstShape])
  
  // Corner radius update function
  const updateCornerRadius = useCallback((value) => {
    if (!editor || !firstShape) return
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { ...firstShape.meta, cornerRadius: Math.max(0, parseFloat(value) || 0) } 
    })
  }, [editor, firstShape])
  
  // Blend mode update function
  const updateBlendMode = useCallback((value) => {
    if (!editor || !firstShape) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: { ...firstShape.meta, blendMode: value }
    })
  }, [editor, firstShape])

  // Shader update function
  const updateShader = useCallback((newShaderConfig) => {
    if (!editor || !firstShape) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: { ...firstShape.meta, shader: newShaderConfig }
    })
  }, [editor, firstShape])

  // Add shader with default preset
  const addShader = useCallback(() => {
    if (!editor || !firstShape) return
    const defaultPreset = 'gradient-two-color'
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: {
        ...firstShape.meta,
        shader: {
          ...DEFAULT_SHADER_CONFIG,
          enabled: true,
          preset: defaultPreset,
          uniforms: createDefaultUniforms(defaultPreset),
          animation: { enabled: true, playing: true, speed: 1.0 }
        }
      }
    })
  }, [editor, firstShape])

  // Remove shader
  const removeShader = useCallback(() => {
    if (!editor || !firstShape) return
    const newMeta = { ...firstShape.meta }
    delete newMeta.shader
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: newMeta
    })
    setShowShaderPresetModal(false)
    setActiveShaderColorIndex(null)
  }, [editor, firstShape])

  // Handle shader preset selection
  const handleSelectShaderPreset = useCallback((presetId) => {
    if (!editor || !firstShape) return
    const preset = getPreset(presetId)
    if (!preset) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: {
        ...firstShape.meta,
        shader: {
          ...(firstShape.meta?.shader || DEFAULT_SHADER_CONFIG),
          enabled: true,
          preset: presetId,
          customGLSL: null,
          uniforms: createDefaultUniforms(presetId),
          animation: { enabled: true, playing: true, speed: 1.0 }
        }
      }
    })
  }, [editor, firstShape])

  // Update shader color uniform
  const updateShaderColor = useCallback((uniformName, hexColor) => {
    if (!editor || !firstShape || !shader?.uniforms) return
    const cleanHex = hexColor.replace('#', '').toUpperCase()
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: {
        ...firstShape.meta,
        shader: {
          ...shader,
          uniforms: {
            ...shader.uniforms,
            [uniformName]: { ...shader.uniforms[uniformName], value: cleanHex }
          }
        }
      }
    })
  }, [editor, firstShape, shader])

  // Toggle shader color visibility
  const toggleShaderColorVisibility = useCallback((uniformName) => {
    if (!editor || !firstShape || !shader?.uniforms) return
    const currentUniform = shader.uniforms[uniformName]
    if (!currentUniform) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: {
        ...firstShape.meta,
        shader: {
          ...shader,
          uniforms: {
            ...shader.uniforms,
            [uniformName]: { ...currentUniform, hidden: !currentUniform.hidden }
          }
        }
      }
    })
  }, [editor, firstShape, shader])

  // Handle shader code change
  const handleShaderCodeChange = useCallback((newCustomGLSL) => {
    if (!editor || !firstShape) return
    if (newCustomGLSL) {
      editor.updateShape({
        id: firstShape.id,
        type: firstShape.type,
        meta: {
          ...firstShape.meta,
          shader: {
            ...(shader || DEFAULT_SHADER_CONFIG),
            enabled: true,
            preset: null,
            customGLSL: newCustomGLSL,
            uniforms: {},
            animation: { enabled: true, playing: true, speed: 1.0 }
          }
        }
      })
    } else {
      // Reset to preset
      updateShader({
        ...shader,
        customGLSL: null
      })
    }
  }, [editor, firstShape, shader, updateShader])

  // Get shader color uniforms
  const shaderColorUniforms = useMemo(() => {
    if (!shader?.enabled || !shader?.uniforms) return []
    return Object.entries(shader.uniforms)
      .filter(([_, config]) => config.type === 'color')
      .map(([name, config]) => ({ name, hidden: config.hidden || false, ...config }))
  }, [shader])

  // Get preset preview gradient for swatch - uses current shader uniforms if available
  const getPresetPreviewGradient = useCallback((presetId) => {
    // First try to get colors from current shader uniforms (user may have changed them)
    if (shader?.uniforms) {
      const currentColors = Object.values(shader.uniforms)
        .filter(u => u.type === 'color')
        .map(u => `#${u.value}`)
      if (currentColors.length >= 2) {
        return `linear-gradient(135deg, ${currentColors.join(', ')})`
      } else if (currentColors.length === 1) {
        return currentColors[0]
      }
    }
    // Fallback to preset defaults
    const preset = getPreset(presetId)
    if (!preset) return '#333'
    const colors = Object.values(preset.uniforms || {})
      .filter(u => u.type === 'color')
      .map(u => `#${u.value}`)
    return colors.length >= 2
      ? `linear-gradient(135deg, ${colors.join(', ')})`
      : colors[0] || '#333'
  }, [shader?.uniforms])

  // Get preset display name
  const getPresetDisplayName = useCallback((presetId) => {
    const preset = getPreset(presetId)
    return preset?.name || 'Unknown'
  }, [])

  // Effects update function
  const updateEffects = useCallback((newEffects) => {
    if (!editor || !firstShape) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      meta: { ...firstShape.meta, effects: newEffects }
    })
  }, [editor, firstShape])

  // Gradient update functions
  const updateGradientAngle = useCallback((angle) => {
    if (!editor || !firstShape) return
    const currentGradient = firstShape.meta?.gradient || {
      type: 'linear',
      angle: 0,
      stops: [
        { color: 'FFFFFF', position: 0 },
        { color: '000000', position: 1 }
      ]
    }
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { 
        ...firstShape.meta, 
        gradient: { ...currentGradient, angle: parseFloat(angle) || 0 } 
      } 
    })
  }, [editor, firstShape])
  
  const addGradient = useCallback(() => {
    if (!editor || !firstShape) return
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { 
        ...firstShape.meta, 
        gradient: {
          type: 'linear',
          angle: 90,
          stops: [
            { color: 'D9D9D9', position: 0, opacity: 1 },
            { color: '737373', position: 1, opacity: 1 }
          ]
        } 
      } 
    })
  }, [editor, firstShape])
  
  const removeGradient = useCallback(() => {
    if (!editor || !firstShape) return
    const newMeta = { ...firstShape.meta }
    delete newMeta.gradient
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: newMeta 
    })
  }, [editor, firstShape])
  
  const updateGradientStop = useCallback((index, updates) => {
    if (!editor || !firstShape || !firstShape.meta?.gradient) return
    const newStops = [...firstShape.meta.gradient.stops]
    if (updates.color !== undefined) newStops[index] = { ...newStops[index], color: updates.color.replace('#', '').toUpperCase() }
    if (updates.position !== undefined) newStops[index] = { ...newStops[index], position: Math.max(0, Math.min(1, updates.position)) }
    if (updates.opacity !== undefined) newStops[index] = { ...newStops[index], opacity: Math.max(0, Math.min(1, updates.opacity)) }
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { 
        ...firstShape.meta, 
        gradient: { ...firstShape.meta.gradient, stops: newStops } 
      } 
    })
  }, [editor, firstShape])
  
  const addGradientStop = useCallback((position, color) => {
    if (!editor || !firstShape || !firstShape.meta?.gradient) return
    const newStops = [...firstShape.meta.gradient.stops, { color: color || 'FFFFFF', position, opacity: 1 }]
    // Sort stops by position
    newStops.sort((a, b) => a.position - b.position)
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { 
        ...firstShape.meta, 
        gradient: { ...firstShape.meta.gradient, stops: newStops } 
      } 
    })
  }, [editor, firstShape])
  
  const deleteGradientStop = useCallback((index) => {
    if (!editor || !firstShape || !firstShape.meta?.gradient) return
    if (firstShape.meta.gradient.stops.length <= 2) return // Minimum 2 stops
    const newStops = firstShape.meta.gradient.stops.filter((_, i) => i !== index)
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { 
        ...firstShape.meta, 
        gradient: { ...firstShape.meta.gradient, stops: newStops } 
      } 
    })
  }, [editor, firstShape])
  
  const reverseGradient = useCallback(() => {
    if (!editor || !firstShape || !firstShape.meta?.gradient) return
    const newStops = firstShape.meta.gradient.stops.map(stop => ({
      ...stop,
      position: 1 - stop.position
    }))
    newStops.sort((a, b) => a.position - b.position)
    editor.updateShape({ 
      id: firstShape.id, 
      type: firstShape.type, 
      meta: { 
        ...firstShape.meta, 
        gradient: { ...firstShape.meta.gradient, stops: newStops } 
      } 
    })
  }, [editor, firstShape])

  // ============================================
  // TEXT SHAPE UPDATES (Full typography system)
  // ============================================

  // Get current typography props from custom-text shape
  const textFontFamily = useValue('textFontFamily', () => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return DEFAULT_TEXT_TYPOGRAPHY.fontFamily
    const shape = editor.getShape(firstShape.id)
    return shape?.props?.fontFamily || DEFAULT_TEXT_TYPOGRAPHY.fontFamily
  }, [editor, firstShape?.id])

  const textFontSize = useValue('textFontSize', () => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return DEFAULT_TEXT_TYPOGRAPHY.fontSize
    const shape = editor.getShape(firstShape.id)
    return shape?.props?.fontSize || DEFAULT_TEXT_TYPOGRAPHY.fontSize
  }, [editor, firstShape?.id])

  const textFontWeight = useValue('textFontWeight', () => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return DEFAULT_TEXT_TYPOGRAPHY.fontWeight
    const shape = editor.getShape(firstShape.id)
    return shape?.props?.fontWeight || DEFAULT_TEXT_TYPOGRAPHY.fontWeight
  }, [editor, firstShape?.id])

  const textLineHeight = useValue('textLineHeight', () => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return DEFAULT_TEXT_TYPOGRAPHY.lineHeight
    const shape = editor.getShape(firstShape.id)
    return shape?.props?.lineHeight || DEFAULT_TEXT_TYPOGRAPHY.lineHeight
  }, [editor, firstShape?.id])

  const textLetterSpacing = useValue('textLetterSpacing', () => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return DEFAULT_TEXT_TYPOGRAPHY.letterSpacing
    const shape = editor.getShape(firstShape.id)
    return shape?.props?.letterSpacing ?? DEFAULT_TEXT_TYPOGRAPHY.letterSpacing
  }, [editor, firstShape?.id])

  const textTextAlign = useValue('textTextAlign', () => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return DEFAULT_TEXT_TYPOGRAPHY.textAlign
    const shape = editor.getShape(firstShape.id)
    return shape?.props?.textAlign || DEFAULT_TEXT_TYPOGRAPHY.textAlign
  }, [editor, firstShape?.id])

  const textVerticalAlign = useValue('textVerticalAlign', () => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return DEFAULT_TEXT_TYPOGRAPHY.verticalAlign
    const shape = editor.getShape(firstShape.id)
    return shape?.props?.verticalAlign || DEFAULT_TEXT_TYPOGRAPHY.verticalAlign
  }, [editor, firstShape?.id])

  // Update typography props
  const updateTextFontFamily = useCallback((fontFamily) => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return
    // Snap weight to nearest available for the new font
    const currentWeight = editor.getShape(firstShape.id)?.props?.fontWeight || 400
    const nearestWeight = findNearestWeight(fontFamily, currentWeight)
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: {
        ...firstShape.props,
        fontFamily,
        fontWeight: nearestWeight
      }
    })
  }, [editor, firstShape])

  const updateTextFontSize = useCallback((fontSize) => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, fontSize }
    })
  }, [editor, firstShape])

  const updateTextFontWeight = useCallback((fontWeight) => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, fontWeight }
    })
  }, [editor, firstShape])

  const updateTextLineHeight = useCallback((lineHeight) => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, lineHeight }
    })
  }, [editor, firstShape])

  const updateTextLetterSpacing = useCallback((letterSpacing) => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, letterSpacing }
    })
  }, [editor, firstShape])

  const updateTextTextAlign = useCallback((textAlign) => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, textAlign }
    })
  }, [editor, firstShape])

  const updateTextVerticalAlign = useCallback((verticalAlign) => {
    if (!editor || !firstShape || firstShape.type !== 'custom-text') return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, verticalAlign }
    })
  }, [editor, firstShape])

  // Legacy tldraw text updates (for 'text' type shapes, not custom-text)
  const updateTextFont = useCallback((font) => {
    if (!editor || !firstShape || !isTextShape) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, font }
    })
  }, [editor, firstShape, isTextShape])

  const updateTextSize = useCallback((size) => {
    if (!editor || !firstShape || !isTextShape) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, size }
    })
  }, [editor, firstShape, isTextShape])

  const updateTextAlign = useCallback((align) => {
    if (!editor || !firstShape || !isTextShape) return
    editor.updateShape({
      id: firstShape.id,
      type: firstShape.type,
      props: { ...firstShape.props, textAlign: align }
    })
  }, [editor, firstShape, isTextShape])

  // ============================================
  // IFRAME ELEMENT EDITING
  // ============================================

  // Use a ref to always have the latest selectedIframeElement
  const selectedIframeElementRef = useRef(selectedIframeElement)
  selectedIframeElementRef.current = selectedIframeElement
  
  // Send a style update to the iframe - uses ref to always get latest value
  const sendIframeStyleUpdate = useCallback((property, value) => {
    const element = selectedIframeElementRef.current
    if (!element) {
      console.log('sendIframeStyleUpdate: No selected element')
      return
    }
    
    // Find the iframe element in the DOM
    const iframe = document.querySelector(`iframe[data-shape-id="${element.shapeId}"]`)
    console.log('sendIframeStyleUpdate:', {
      property,
      value,
      elementId: element.elementId,
      shapeId: element.shapeId,
      iframeFound: !!iframe
    })
    
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage({
        type: 'update-element-style',
        elementId: element.elementId,
        property: property,
        value
      }, '*')
      console.log('sendIframeStyleUpdate: postMessage sent')
    } else {
      console.log('sendIframeStyleUpdate: No iframe contentWindow found')
    }
  }, [])
  
  // Handle iframe element property change - uses refs to always get latest values
  const handleIframePropertyChange = useCallback((property, newValue, cssUnit = '') => {
    const element = selectedIframeElementRef.current
    const addEditFn = stateRef?.current?.addEdit
    const storeOriginalFn = stateRef?.current?.storeOriginalValue
    
    console.log('handleIframePropertyChange called:', { property, newValue, cssUnit, element, addEditFn: !!addEditFn })
    
    if (!element) {
      console.log('handleIframePropertyChange: No element selected')
      return
    }
    
    if (!addEditFn) {
      console.log('handleIframePropertyChange: No addEdit function')
      return
    }
    
    const elementKey = element.key
    
    // Handle aspect ratio for width/height
    if (isIframeAspectRatioLocked && iframeAspectRatio > 0 && (property === 'width' || property === 'height')) {
      const numValue = parseFloat(newValue) || 0
      if (numValue > 0) {
        const otherProperty = property === 'width' ? 'height' : 'width'
        const otherValue = property === 'width' ? numValue / iframeAspectRatio : numValue * iframeAspectRatio
        
        // Update both properties
        const properties = [
          { prop: property, value: newValue },
          { prop: otherProperty, value: Math.round(otherValue).toString() }
        ]
        
        properties.forEach(({ prop, value }) => {
          const originalKey = `${elementKey}-${prop}`
          const originalValue = element.styles?.[prop] || ''
          
          if (!storedOriginals.current.has(originalKey)) {
            if (storeOriginalFn) {
              storeOriginalFn(elementKey, prop, originalValue)
            }
            storedOriginals.current.add(originalKey)
          }
          
          const formattedValue = cssUnit ? `${value}${cssUnit}` : value
          
          setIframeEditedValues(prev => ({
            ...prev,
            [prop]: value
          }))
          
          sendIframeStyleUpdate(prop, formattedValue)
          
          let elementSelector = element.tagName
          if (element.className) {
            elementSelector += `.${element.className.split(' ')[0]}`
          }
          
          addEditFn({
            elementKey,
            shapeId: element.shapeId,
            elementId: element.elementId,
            elementSelector,
            textContent: element.textContent,
            property: prop,
            oldValue: originalValue,
            newValue: formattedValue
          })
        })
        
        return
      }
    }
    
    // Regular property change (non-aspect-ratio-locked or other properties)
    const originalKey = `${elementKey}-${property}`
    const originalValue = element.styles?.[property] || ''
    
    console.log('handleIframePropertyChange: originalValue for', property, '=', originalValue)
    
    if (!storedOriginals.current.has(originalKey)) {
      if (storeOriginalFn) {
        storeOriginalFn(elementKey, property, originalValue)
        console.log('handleIframePropertyChange: Stored original value:', originalKey, '=', originalValue)
      }
      storedOriginals.current.add(originalKey)
    }
    
    const formattedValue = cssUnit ? `${newValue}${cssUnit}` : newValue
    
    setIframeEditedValues(prev => ({
      ...prev,
      [property]: newValue
    }))
    
    sendIframeStyleUpdate(property, formattedValue)
    
    let elementSelector = element.tagName
    if (element.className) {
      elementSelector += `.${element.className.split(' ')[0]}`
    }
    
    addEditFn({
      elementKey,
      shapeId: element.shapeId,
      elementId: element.elementId,
      elementSelector,
      textContent: element.textContent,
      property,
      oldValue: originalValue,
      newValue: formattedValue
    })
  }, [stateRef, sendIframeStyleUpdate, isIframeAspectRatioLocked, iframeAspectRatio])
  
  // Reset edited values when element changes
  useEffect(() => {
    setIframeEditedValues({})
    storedOriginals.current.clear()
  }, [selectedIframeElement?.key])

  // Reset shader modal state when selection changes
  useEffect(() => {
    setShowShaderPresetModal(false)
    setActiveShaderColorIndex(null)
  }, [firstShape?.id])

  // Get the current value for an iframe property (edited or original)
  const getIframeValue = useCallback((property, defaultValue) => {
    if (iframeEditedValues[property] !== undefined) {
      return iframeEditedValues[property]
    }
    return defaultValue
  }, [iframeEditedValues])
  
  const alignShapes = useCallback((alignment) => {
    if (!editor || selectedShapes.length === 0) return
    const alignMap = { 'left': 'left', 'center-h': 'center-horizontal', 'right': 'right', 'top': 'top', 'center-v': 'center-vertical', 'bottom': 'bottom' }
    editor.alignShapes(editor.getSelectedShapeIds(), alignMap[alignment])
  }, [editor, selectedShapes])
  
  const flipShape = useCallback((direction) => {
    if (!editor || !firstShape) return
    editor.flipShapes(editor.getSelectedShapeIds(), direction)
  }, [editor, firstShape])
  
  // Helper to select all text on focus
  const handleInputFocus = useCallback((e) => {
    e.target.select()
  }, [])
  
  // Drag to adjust value functionality
  const [dragState, setDragState] = useState(null)
  
  const handleDragStart = useCallback((e, field, currentValue, updateFn) => {
    e.preventDefault()
    setDragState({
      field,
      startX: e.clientX,
      startValue: parseFloat(currentValue) || 0,
      updateFn
    })
  }, [])
  
  useEffect(() => {
    if (!dragState) return
    
    const handleMouseMove = (e) => {
      const delta = e.clientX - dragState.startX
      const change = Math.round(delta / 2) // 2px movement = 1 unit change
      const newValue = dragState.startValue + change
      dragState.updateFn(newValue.toString())
    }
    
    const handleMouseUp = () => {
      setDragState(null)
    }
    
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [dragState])
  
  useEffect(() => {
    setIsEditingName(false)
    setShowColorPicker(false)
    setShowStrokeColorPicker(false)
    setFontDropdownOpen(false)
    setFontSearchQuery('')
    setWeightDropdownOpen(false)
    setBlendModeDropdownOpen(false)
    
    // Sync aspect ratio lock state from shape meta
    if (firstShape?.meta?.aspectRatioLocked !== undefined) {
      setIsAspectRatioLocked(firstShape.meta.aspectRatioLocked)
      if (firstShape.meta.aspectRatio) {
        setAspectRatio(firstShape.meta.aspectRatio)
      }
    } else {
      // Default to unlocked if not set
      setIsAspectRatioLocked(false)
    }
  }, [firstShape?.id, selectedIframeElement?.key])
  
  // Extract iframe element properties
  const iframeElementStyles = selectedIframeElement?.styles || {}
  const iframeElementTagName = selectedIframeElement?.tagName || ''
  const iframeElementClassName = selectedIframeElement?.className || ''
  
  // Check if the iframe element is a text-only element vs a container/interactive element
  const pureTextTags = ['p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'label', 'li', 'td', 'th']
  const containerTags = ['div', 'button', 'input', 'select', 'textarea', 'section', 'nav', 'header', 'footer', 'main', 'article', 'aside', 'form', 'fieldset', 'table', 'tr', 'img']
  const tagLower = iframeElementTagName.toLowerCase()
  const isTextElement = pureTextTags.includes(tagLower)
  const isContainerElement = containerTags.includes(tagLower)
  const hasElement = isTextElement || isContainerElement

  // Parse iframe element styles for display
  const iframeX = Math.round(selectedIframeElement?.bounds?.x || 0)
  const iframeY = Math.round(selectedIframeElement?.bounds?.y || 0)
  const iframeW = Math.round(selectedIframeElement?.bounds?.width || 0)
  const iframeH = Math.round(selectedIframeElement?.bounds?.height || 0)
  const iframeFontFamily = parseFontFamily(iframeElementStyles.fontFamily)
  const iframeFontSize = parseFontSize(iframeElementStyles.fontSize)
  const iframeFontWeight = parseFontWeight(iframeElementStyles.fontWeight)
  const iframeBgColor = iframeElementStyles.backgroundColor || 'transparent'
  const iframeColor = iframeElementStyles.color || '#000000'
  
  // Convert rgb/rgba to hex for color inputs
  const rgbToHexFromStyle = (rgbStr) => {
    if (!rgbStr || rgbStr === 'transparent') return 'FFFFFF'
    const match = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
    if (match) {
      const r = parseInt(match[1])
      const g = parseInt(match[2])
      const b = parseInt(match[3])
      return rgbToHex(r, g, b)
    }
    return 'FFFFFF'
  }
  
  const iframeBgColorHex = rgbToHexFromStyle(iframeBgColor)
  const iframeTextColorHex = rgbToHexFromStyle(iframeColor)

  // For containers, Fill controls background-color; for text elements, Fill controls color
  const fillCssProperty = isContainerElement ? 'backgroundColor' : 'color'
  const fillDisplayHex = isContainerElement ? iframeBgColorHex : iframeTextColorHex

  // Toggle iframe aspect ratio lock
  const toggleIframeAspectRatioLock = useCallback(() => {
    if (!isIframeAspectRatioLocked && iframeW > 0 && iframeH > 0) {
      // Locking - store current aspect ratio
      setIframeAspectRatio(iframeW / iframeH)
    }
    setIsIframeAspectRatioLocked(!isIframeAspectRatioLocked)
  }, [isIframeAspectRatioLocked, iframeW, iframeH])
  
  // CSS Properties for CSS tab - grouped by category
  const cssPropertyGroups = useMemo(() => {
    if (!selectedIframeElement?.styles) return {}
    
    const styles = selectedIframeElement.styles
    
    // Define property groups
    const groups = {
      'Layout': ['display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'boxSizing', 'overflow', 'overflowX', 'overflowY'],
      'Flexbox': ['flexDirection', 'flexWrap', 'justifyContent', 'alignItems', 'alignContent', 'gap', 'rowGap', 'columnGap', 'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'order'],
      'Grid': ['gridTemplateColumns', 'gridTemplateRows', 'gridColumn', 'gridRow', 'gridArea', 'gridGap'],
      'Typography': ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textAlign', 'textDecoration', 'textTransform', 'whiteSpace', 'wordBreak', 'wordSpacing'],
      'Colors': ['color', 'backgroundColor', 'opacity'],
      'Borders': ['border', 'borderWidth', 'borderStyle', 'borderColor', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'],
      'Effects': ['boxShadow', 'textShadow', 'filter', 'backdropFilter', 'transform', 'transition', 'animation'],
      'Other': []
    }
    
    // Track which properties have been assigned
    const assignedProps = new Set()
    Object.values(groups).flat().forEach(p => assignedProps.add(p))
    
    // Filter and organize properties
    const result = {}
    
    Object.entries(groups).forEach(([groupName, propList]) => {
      const groupProps = propList
        .filter(prop => {
          const value = styles[prop]
          // Filter out empty, initial, or webkit-prefixed values
          return value && value !== 'initial' && value !== 'none' && value !== 'auto' && value !== 'normal' && value !== '0px'
        })
        .map(prop => [prop, styles[prop]])
        .filter(([_, value]) => {
          // Apply search filter
          if (!cssSearchQuery) return true
          return _.toLowerCase().includes(cssSearchQuery.toLowerCase()) || 
                 (value && value.toString().toLowerCase().includes(cssSearchQuery.toLowerCase()))
        })
      
      if (groupProps.length > 0) {
        result[groupName] = groupProps
      }
    })
    
    // Add "Other" for unassigned properties that have values
    const otherProps = Object.entries(styles)
      .filter(([prop, value]) => {
        // Skip webkit and internal properties
        if (prop.startsWith('webkit') || prop.startsWith('-')) return false
        // Skip already assigned
        if (assignedProps.has(prop)) return false
        // Skip empty values
        if (!value || value === 'initial' || value === 'none') return false
        // Apply search filter
        if (!cssSearchQuery) return true
        return prop.toLowerCase().includes(cssSearchQuery.toLowerCase()) || 
               (value && value.toString().toLowerCase().includes(cssSearchQuery.toLowerCase()))
      })
    
    if (otherProps.length > 0) {
      result['Other'] = otherProps
    }
    
    return result
  }, [selectedIframeElement?.styles, cssSearchQuery])
  
  if (isCodeEditorOpen || (!hasSelection && !hasIframeSelection)) return null
  
  // Prevent clicks in the panel from deselecting shapes
  const handlePanelPointerDown = (e) => {
    e.stopPropagation()
  }
  
  // If we have an iframe element selected, show iframe element panel
  if (hasIframeSelection) {
    const elementDisplayName = iframeElementClassName 
      ? `${iframeElementTagName}.${iframeElementClassName.split(' ')[0]}`
      : iframeElementTagName
    
    return (
      <div className="figma-style-panel" style={{ right: `${sidebarWidth}px` }} onPointerDown={handlePanelPointerDown}>
        {/* Element Name */}
        <div className="fsp-selection-name">
          <span className="fsp-name-text">{elementDisplayName}</span>
        </div>
        
        {/* Visual Edit Controls - only show when there are pending edits */}
        {hasEdits && (
          <div className="fsp-edit-controls">
            <span className="fsp-edit-count">
              {editCount} Edit{editCount !== 1 ? 's' : ''}
            </span>
            
            <div className="fsp-edit-actions">
              <button 
                className="fsp-edit-btn fsp-edit-undo-btn" 
                onClick={handleUndoEdits} 
                title="Undo all visual edits"
              >
                Undo
              </button>
              
              <button 
                className="fsp-edit-btn fsp-edit-apply-btn" 
                onClick={handleApply}
                disabled={isApplying}
                title="Apply edits to code"
              >
                {isApplying ? 'Applying...' : 'Apply to Code'}
              </button>
            </div>
          </div>
        )}
        
        {/* Tabs */}
        <div className="fsp-tabs">
          <button 
            className={`fsp-tab ${activeTab === 'design' ? 'fsp-tab-active' : ''}`}
            onClick={() => setActiveTab('design')}
          >
            Design
          </button>
          <button 
            className={`fsp-tab ${activeTab === 'css' ? 'fsp-tab-active' : ''}`}
            onClick={() => setActiveTab('css')}
          >
            CSS
          </button>
        </div>
        
        {/* Design Tab Content */}
        {activeTab === 'design' && (
          <>
        {/* Text Section - only for text elements */}
        {isTextElement && (
          <div className="fsp-section fsp-text-section">
            <div className="fsp-section-title">Typography</div>
            
            {/* Font Family Row */}
            <div className="fsp-font-row">
              <div className="fsp-dropdown-wrapper fsp-font-dropdown">
                <button
                  className="fsp-dropdown-button fsp-font-button"
                  onClick={() => {
                    setFontDropdownOpen(!fontDropdownOpen)
                    setFontSearchQuery('')
                  }}
                >
                  <span>{getIframeValue('fontFamily', iframeFontFamily)}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                    <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </button>
                {fontDropdownOpen && createPortal(
                  <div className="fsp-font-floating-panel" onMouseDown={(e) => e.stopPropagation()}>
                    <div className="fsp-font-floating-header">
                      <span className="fsp-font-floating-title">Fonts</span>
                      <button className="fsp-font-floating-close" onClick={() => setFontDropdownOpen(false)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                          <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      </button>
                    </div>
                    <div className="fsp-font-floating-search">
                      <input
                        ref={fontSearchInputRef}
                        type="text"
                        placeholder="Search fonts..."
                        value={fontSearchQuery}
                        onChange={(e) => setFontSearchQuery(e.target.value)}
                        autoFocus
                      />
                    </div>
                    <div className="fsp-font-floating-list">
                      {FONT_OPTIONS
                        .filter(font => font.toLowerCase().includes(fontSearchQuery.toLowerCase()))
                        .map(font => (
                        <button
                          key={font}
                          className={`fsp-font-floating-item ${font === getIframeValue('fontFamily', iframeFontFamily) ? 'selected' : ''}`}
                          onClick={() => {
                            setIframeEditedValues(prev => ({ ...prev, fontFamily: font }))
                            handleIframePropertyChange('fontFamily', font, '')
                            setFontDropdownOpen(false)
                          }}
                          style={{ fontFamily: font }}
                        >
                          {font}
                          {font === getIframeValue('fontFamily', iframeFontFamily) && (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                              <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </button>
                      ))}
                      {FONT_OPTIONS.filter(font => font.toLowerCase().includes(fontSearchQuery.toLowerCase())).length === 0 && (
                        <div className="fsp-font-floating-empty">No fonts found</div>
                      )}
                    </div>
                  </div>,
                  document.body
                )}
              </div>
            </div>
            
            {/* Font Weight and Size Row */}
            <div className="fsp-input-row fsp-font-settings-row">
              {/* Weight Dropdown */}
              <div className="fsp-dropdown-wrapper fsp-weight-dropdown">
                <button 
                  className="fsp-dropdown-button"
                  onClick={() => setWeightDropdownOpen(!weightDropdownOpen)}
                >
                  <span>{getIframeValue('fontWeight', iframeFontWeight)}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                    <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </button>
                {weightDropdownOpen && (
                  <div className="fsp-dropdown-menu">
                    {FONT_WEIGHT_OPTIONS.map(opt => (
                      <button 
                        key={opt.value}
                        className={`fsp-dropdown-item ${opt.value === getIframeValue('fontWeight', iframeFontWeight) ? 'fsp-dropdown-item-selected' : ''}`}
                        onClick={() => {
                          setIframeEditedValues(prev => ({ ...prev, fontWeight: opt.value }))
                          handleIframePropertyChange('fontWeight', opt.value, '')
                          setWeightDropdownOpen(false)
                        }}
                      >
                        {opt.value} - {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Font Size Input */}
              <div className="fsp-input-group fsp-fontsize-input">
                <input 
                  type="number" 
                  className="fsp-input" 
                  value={getIframeValue('fontSize', Math.round(iframeFontSize))}
                  onChange={(e) => handleIframePropertyChange('fontSize', e.target.value, 'px')}
                  onFocus={handleInputFocus}
                />
                <span className="fsp-input-suffix">px</span>
              </div>
            </div>
            
            {/* Line Height and Letter Spacing Row */}
            <div className="fsp-input-row fsp-font-settings-row">
              <div className="fsp-input-group">
                <span className="fsp-input-label">Line</span>
                <input 
                  type="text" 
                  className="fsp-input" 
                  value={getIframeValue('lineHeight', iframeElementStyles.lineHeight || 'normal')}
                  onChange={(e) => handleIframePropertyChange('lineHeight', e.target.value, '')}
                  onFocus={handleInputFocus}
                  placeholder="normal"
                />
              </div>
              <div className="fsp-input-group">
                <span className="fsp-input-label">Letter</span>
                <input 
                  type="text" 
                  className="fsp-input" 
                  value={getIframeValue('letterSpacing', iframeElementStyles.letterSpacing || 'normal')}
                  onChange={(e) => handleIframePropertyChange('letterSpacing', e.target.value, '')}
                  onFocus={handleInputFocus}
                  placeholder="normal"
                />
              </div>
            </div>
          </div>
        )}
        
        {/* Position */}
        <div className="fsp-section">
          <div className="fsp-section-title">Position</div>
          <div className="fsp-input-row">
            <div className="fsp-input-group">
              <span className="fsp-input-label">X</span>
              <input type="number" className="fsp-input" value={iframeX} readOnly />
            </div>
            <div className="fsp-input-group">
              <span className="fsp-input-label">Y</span>
              <input type="number" className="fsp-input" value={iframeY} readOnly />
            </div>
          </div>
          <div className="fsp-input-row">
            <div className={`fsp-input-group fsp-with-icon fsp-rotation-input ${dragState?.field === 'iframe-rotation' ? 'fsp-dragging' : ''}`}>
              <span 
                className="fsp-input-icon"
                onMouseDown={(e) => {
                  const currentRotation = getIframeValue('transform-rotation', 0)
                  handleDragStart(e, 'iframe-rotation', currentRotation, (val) => handleIframePropertyChange('transform', `rotate(${val}deg)`, ''))
                }}
              >
                <img src={RotateIcon} alt="Rotation" width="14" height="14" />
              </span>
              <input 
                type="number" 
                className="fsp-input" 
                value={getIframeValue('transform-rotation', 0)}
                onChange={(e) => handleIframePropertyChange('transform', `rotate(${e.target.value}deg)`, '')}
                onFocus={handleInputFocus}
              />
            </div>
            <div className="fsp-flip-constrain-group">
              <button className="fsp-icon-btn" title="Flip horizontal">
                <img src={FlipHorizontalIcon} alt="Flip horizontal" width="14" height="14" />
              </button>
              <button className="fsp-icon-btn" title="Flip vertical">
                <img src={FlipVerticalIcon} alt="Flip vertical" width="14" height="14" />
              </button>
              <button className="fsp-icon-btn" title="Constrain proportions">
                <img src={GridIcon} alt="Constrain proportions" width="14" height="14" />
              </button>
            </div>
          </div>
        </div>
        
        {/* Layout */}
        <div className="fsp-section">
          <div className="fsp-section-title">Layout</div>
          <div className="fsp-input-row">
            <div className="fsp-input-group">
              <span className="fsp-input-label">W</span>
              <input 
                type="number" 
                className="fsp-input" 
                value={getIframeValue('width', iframeW)}
                onChange={(e) => handleIframePropertyChange('width', e.target.value, 'px')}
                onFocus={handleInputFocus}
              />
            </div>
            <div className="fsp-input-group">
              <span className="fsp-input-label">H</span>
              <input 
                type="number" 
                className="fsp-input" 
                value={getIframeValue('height', iframeH)}
                onChange={(e) => handleIframePropertyChange('height', e.target.value, 'px')}
                onFocus={handleInputFocus}
              />
            </div>
            <button 
              className={`fsp-icon-btn ${isIframeAspectRatioLocked ? 'fsp-aspect-locked' : ''}`}
              onClick={toggleIframeAspectRatioLock}
              title={isIframeAspectRatioLocked ? "Unlock aspect ratio" : "Lock aspect ratio"}
            >
              <img 
                className="fsp-icon-locked"
                src={LinkIcon} 
                alt="Locked" 
                width="14" 
                height="14" 
              />
              <img 
                className="fsp-icon-unlocked"
                src={LinkBrokenIcon} 
                alt="Unlocked" 
                width="14" 
                height="14" 
              />
            </button>
          </div>
        </div>
        
        {/* Appearance */}
        <div className="fsp-section">
          <div className="fsp-section-title">Appearance</div>
          <div className="fsp-input-row">
            <div className={`fsp-input-group fsp-with-icon ${dragState?.field === 'iframe-opacity' ? 'fsp-dragging' : ''}`}>
              <span 
                className="fsp-input-icon"
                onMouseDown={(e) => {
                  const currentOpacity = Math.round((parseFloat(getIframeValue('opacity', iframeElementStyles.opacity || '1')) || 1) * 100)
                  handleDragStart(e, 'iframe-opacity', currentOpacity, (val) => handleIframePropertyChange('opacity', (parseFloat(val) || 0) / 100, ''))
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </span>
              <input 
                type="number" 
                className="fsp-input" 
                value={Math.round((parseFloat(getIframeValue('opacity', iframeElementStyles.opacity || '1')) || 1) * 100)}
                onChange={(e) => handleIframePropertyChange('opacity', (parseFloat(e.target.value) || 0) / 100, '')}
                onFocus={handleInputFocus}
              />
              <span className="fsp-input-suffix">%</span>
            </div>
          </div>
        </div>
        
        {/* Fill Color - background for containers, text color for text elements */}
        {hasElement && (
          <div className="fsp-section fsp-fill-section">
            <div className="fsp-section-title">Fill</div>
            <div className="fsp-fill-row">
              <button
                className="fsp-color-swatch"
                style={{ backgroundColor: `#${getIframeValue(fillCssProperty, fillDisplayHex)}` }}
                onClick={(e) => { e.stopPropagation(); setShowStrokeColorPicker(!showStrokeColorPicker) }}
                title={isContainerElement ? "Background color" : "Fill color"}
              />
              <div className="fsp-input-group fsp-fill-hex-input">
                <input
                  type="text"
                  className="fsp-input"
                  value={getIframeValue(fillCssProperty, fillDisplayHex)}
                  onChange={(e) => {
                    const hex = e.target.value.replace('#', '').toUpperCase()
                    setIframeEditedValues(prev => ({ ...prev, [fillCssProperty]: hex }))
                    handleIframePropertyChange(fillCssProperty, `#${hex}`, '')
                  }}
                  onFocus={handleInputFocus}
                />
              </div>
              <div className="fsp-input-group fsp-fill-opacity-input">
                <input
                  type="number"
                  className="fsp-input"
                  value={100}
                  onFocus={handleInputFocus}
                />
                <span className="fsp-input-suffix">%</span>
              </div>
              <button className="fsp-icon-btn-sm">
                <img src={EyeIcon} alt="Toggle visibility" width="14" height="14" />
              </button>
              <button className="fsp-icon-btn-sm fsp-remove-btn">
                <img src={MinusIcon} alt="Remove" width="14" height="14" />
              </button>
            </div>
            {/* Color Picker Panel */}
            {showStrokeColorPicker && (
              <ColorPicker
                color={getIframeValue(fillCssProperty, fillDisplayHex)}
                opacity={100}
                onColorChange={(hex) => {
                  setIframeEditedValues(prev => ({ ...prev, [fillCssProperty]: hex }))
                  handleIframePropertyChange(fillCssProperty, `#${hex}`, '')
                }}
                onOpacityChange={() => {}}
                onClose={() => setShowStrokeColorPicker(false)}
              />
            )}
          </div>
        )}
        
        {/* Stroke */}
        <div className="fsp-section fsp-fill-section">
          <div className="fsp-section-header">
            <div className="fsp-section-title">Stroke</div>
            <button className="fsp-icon-btn-sm">
              <img src={PlusIcon} alt="Add stroke" width="14" height="14" />
            </button>
          </div>
        </div>
          </>
        )}
        
        {/* CSS Tab Content */}
        {activeTab === 'css' && (
          <div className="fsp-css-panel">
            <div className="fsp-css-properties">
              {Object.entries(cssPropertyGroups).map(([groupName, props]) => (
                <div key={groupName} className="fsp-css-group">
                  <div className="fsp-css-group-title">{groupName}</div>
                  {props.map(([prop, value]) => (
                    <div key={prop} className="fsp-css-property">
                      <span className="fsp-css-prop-name">{prop}</span>
                      <input 
                        className="fsp-css-prop-value"
                        type="text"
                        value={getIframeValue(prop, value)}
                        onChange={(e) => handleIframePropertyChange(prop, e.target.value, '')}
                        onFocus={handleInputFocus}
                      />
                    </div>
                  ))}
                </div>
              ))}
              
              {Object.keys(cssPropertyGroups).length === 0 && (
                <div className="fsp-css-empty">
                  {cssSearchQuery ? 'No matching properties' : 'No CSS properties available'}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }
  
  return (
    <div className="figma-style-panel" style={{ right: `${sidebarWidth}px` }} onPointerDown={handlePanelPointerDown}>
      {/* Selection Name */}
      <div className="fsp-selection-name">
        {isEditingName ? (
          <input type="text" className="fsp-name-input" value={editedName} onChange={(e) => setEditedName(e.target.value)} onBlur={handleNameSubmit} onKeyDown={(e) => e.key === 'Enter' ? handleNameSubmit() : e.key === 'Escape' && setIsEditingName(false)} autoFocus />
        ) : (
          <span className={`fsp-name-text ${canRename ? 'fsp-name-editable' : ''}`} onDoubleClick={handleNameDoubleClick}>{selectionName}</span>
        )}
      </div>

      {/* Position */}
      <div className="fsp-section">
        <div className="fsp-section-title">Position</div>
        <div className="fsp-input-row">
          <div className="fsp-button-group fsp-align-group-left">
            <button className="fsp-icon-btn" onClick={() => alignShapes('left')}>
              <img src={AlignLeftIcon} alt="Align left" width="14" height="14" />
            </button>
            <button className="fsp-icon-btn" onClick={() => alignShapes('center-h')}>
              <img src={AlignCenterHIcon} alt="Align center horizontally" width="14" height="14" />
            </button>
            <button className="fsp-icon-btn" onClick={() => alignShapes('right')}>
              <img src={AlignRightIcon} alt="Align right" width="14" height="14" />
            </button>
          </div>
          <div className="fsp-button-group fsp-align-group-right">
            <button className="fsp-icon-btn" onClick={() => alignShapes('top')}>
              <img src={AlignTopIcon} alt="Align top" width="14" height="14" />
            </button>
            <button className="fsp-icon-btn" onClick={() => alignShapes('center-v')}>
              <img src={AlignCenterVIcon} alt="Align center vertically" width="14" height="14" />
            </button>
            <button className="fsp-icon-btn" onClick={() => alignShapes('bottom')}>
              <img src={AlignBottomIcon} alt="Align bottom" width="14" height="14" />
            </button>
          </div>
        </div>
        <div className="fsp-input-row">
          <div className={`fsp-input-group fsp-position-x ${dragState?.field === 'x' ? 'fsp-dragging' : ''}`}><span className="fsp-input-label" onMouseDown={(e) => handleDragStart(e, 'x', shapeX, (val) => updatePosition('x', val))}>X</span><input type="number" className="fsp-input" value={shapeX} onChange={(e) => updatePosition('x', e.target.value)} onFocus={handleInputFocus} /></div>
          <div className={`fsp-input-group fsp-position-y ${dragState?.field === 'y' ? 'fsp-dragging' : ''}`}><span className="fsp-input-label" onMouseDown={(e) => handleDragStart(e, 'y', shapeY, (val) => updatePosition('y', val))}>Y</span><input type="number" className="fsp-input" value={shapeY} onChange={(e) => updatePosition('y', e.target.value)} onFocus={handleInputFocus} /></div>
        </div>
        <div className="fsp-input-row">
          <div className={`fsp-input-group fsp-with-icon fsp-rotation-input ${dragState?.field === 'rotation' ? 'fsp-dragging' : ''}`}>
            <span className="fsp-input-icon" onMouseDown={(e) => handleDragStart(e, 'rotation', shapeRotation, (val) => updateRotation(val))}><img src={RotateIcon} alt="Rotation" width="14" height="14" /></span>
            <input type="number" className="fsp-input" value={shapeRotation} onChange={(e) => updateRotation(e.target.value)} onFocus={handleInputFocus} />
          </div>
          <div className="fsp-flip-constrain-group">
            <button className="fsp-icon-btn" onClick={() => flipShape('horizontal')}>
              <img src={FlipHorizontalIcon} alt="Flip horizontal" width="14" height="14" />
            </button>
            <button className="fsp-icon-btn" onClick={() => flipShape('vertical')}>
              <img src={FlipVerticalIcon} alt="Flip vertical" width="14" height="14" />
            </button>
            <button className="fsp-icon-btn" onClick={() => flipShape('vertical')}>
              <img src={GridIcon} alt="Constrain proportions" width="14" height="14" />
            </button>
          </div>
        </div>
        </div>
        
      {/* Layout */}
      <div className="fsp-section">
        <div className="fsp-section-title">Layout</div>
        <div className="fsp-input-row">
          <div className={`fsp-input-group ${dragState?.field === 'w' ? 'fsp-dragging' : ''}`}><span className="fsp-input-label" onMouseDown={(e) => handleDragStart(e, 'w', shapeW, (val) => updateSize('w', val))}>W</span><input type="number" className="fsp-input" value={shapeW} onChange={(e) => updateSize('w', e.target.value)} onFocus={handleInputFocus} /></div>
          <div className={`fsp-input-group ${dragState?.field === 'h' ? 'fsp-dragging' : ''}`}><span className="fsp-input-label" onMouseDown={(e) => handleDragStart(e, 'h', shapeH, (val) => updateSize('h', val))}>H</span><input type="number" className="fsp-input" value={shapeH} onChange={(e) => updateSize('h', e.target.value)} onFocus={handleInputFocus} /></div>
          <button 
            className={`fsp-icon-btn ${isAspectRatioLocked ? 'fsp-aspect-locked' : ''}`}
            onClick={toggleAspectRatioLock}
            title={isAspectRatioLocked ? "Unlock aspect ratio" : "Lock aspect ratio"}
          >
            <img 
              className="fsp-icon-locked"
              src={LinkIcon} 
              alt="Locked" 
              width="14" 
              height="14" 
            />
            <img 
              className="fsp-icon-unlocked"
              src={LinkBrokenIcon} 
              alt="Unlocked" 
              width="14" 
              height="14" 
            />
          </button>
        </div>
      </div>
      
      {/* Appearance */}
      <div className="fsp-section">
        <div className="fsp-section-title">Appearance</div>
        <div className="fsp-input-row">
          <div className={`fsp-input-group fsp-with-icon ${dragState?.field === 'opacity' ? 'fsp-dragging' : ''}`}>
            <span className="fsp-input-icon" onMouseDown={(e) => handleDragStart(e, 'opacity', shapeOpacity, (val) => updateShapeOpacity(val))}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/></svg>
            </span>
            <input type="number" className="fsp-input" value={shapeOpacity} onChange={(e) => updateShapeOpacity(e.target.value)} onFocus={handleInputFocus} />
            <span className="fsp-input-suffix">%</span>
          </div>
        </div>
      </div>

      {/* Typography Section - Full typography panel for custom-text shapes */}
      {isCustomTextShape && firstShape && (
        <div className="fsp-section">
          <div className="fsp-section-title">Typography</div>
          <TypographyPanel
            fontFamily={textFontFamily}
            fontSize={textFontSize}
            fontWeight={textFontWeight}
            lineHeight={textLineHeight}
            letterSpacing={textLetterSpacing}
            textAlign={textTextAlign}
            verticalAlign={textVerticalAlign}
            onFontFamilyChange={updateTextFontFamily}
            onFontSizeChange={updateTextFontSize}
            onFontWeightChange={updateTextFontWeight}
            onLineHeightChange={updateTextLineHeight}
            onLetterSpacingChange={updateTextLetterSpacing}
            onTextAlignChange={updateTextTextAlign}
            onVerticalAlignChange={updateTextVerticalAlign}
          />
        </div>
      )}

      {/* Legacy Typography Section - only for basic tldraw text shapes (not custom-text) */}
      {isTextShape && !isCustomTextShape && firstShape && (
        <div className="fsp-section">
          <div className="fsp-section-title">Typography</div>

          {/* Font Row */}
          <div className="fsp-input-row">
            <div className="fsp-dropdown-wrapper" style={{ flex: 1 }}>
              <button
                ref={fontDropdownButtonRef}
                className="fsp-dropdown-button"
                onClick={() => {
                  if (!tldrawFontDropdownOpen && fontDropdownButtonRef.current) {
                    const rect = fontDropdownButtonRef.current.getBoundingClientRect()
                    setFontDropdownPosition({
                      top: rect.top,
                      right: window.innerWidth - rect.left + 8
                    })
                  }
                  setTldrawFontDropdownOpen(!tldrawFontDropdownOpen)
                }}
              >
                <span>{TLDRAW_FONT_OPTIONS.find(f => f.value === firstShape.props.font)?.label || 'Draw'}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                  <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
              {tldrawFontDropdownOpen && (
                <div
                  className="fsp-dropdown-menu"
                  style={{ top: fontDropdownPosition.top, right: fontDropdownPosition.right }}
                >
                  {TLDRAW_FONT_OPTIONS.map(font => (
                    <button
                      key={font.value}
                      className={`fsp-dropdown-item ${font.value === firstShape.props.font ? 'fsp-dropdown-item-selected' : ''}`}
                      onClick={() => {
                        updateTextFont(font.value)
                        setTldrawFontDropdownOpen(false)
                      }}
                    >
                      {font.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Alignment Row */}
          <div className="fsp-input-row fsp-text-align-row">
            {TLDRAW_ALIGN_OPTIONS.map(align => (
              <button
                key={align.value}
                className={`fsp-text-align-btn ${firstShape.props.textAlign === align.value ? 'fsp-text-align-btn-active' : ''}`}
                onClick={() => updateTextAlign(align.value)}
                title={`Align ${align.label.toLowerCase()}`}
              >
                {align.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Radius - only show for custom-rectangle */}
      {isRectangleShape && (
      <div className="fsp-section">
        <div className="fsp-section-title">Radius</div>
        <div className="fsp-radius-row">
            <input 
              type="range" 
              className="fsp-slider" 
              min="0" 
              max="100" 
              value={cornerRadius} 
              onChange={(e) => updateCornerRadius(e.target.value)} 
            />
            <input 
              type="number" 
              className="fsp-input fsp-input-sm" 
              value={cornerRadius} 
              onChange={(e) => updateCornerRadius(e.target.value)} 
              onFocus={handleInputFocus}
            />
        </div>
      </div>
      )}
      
      {/* Fill */}
      <div className="fsp-section fsp-fill-section">
        <div className="fsp-section-title">Fill</div>

        {/* Shader Color Fills - replace regular fill when shader has color uniforms */}
        {shader?.enabled && shaderColorUniforms.length > 0 ? (
          <>
            {shaderColorUniforms.map((colorUniform, index) => (
              <div
                key={colorUniform.name}
                className={`fsp-fill-row ${colorUniform.hidden ? 'fsp-fill-row-hidden' : ''}`}
                style={{ marginTop: index > 0 ? '10px' : '0' }}
              >
                <button
                  className="fsp-color-swatch"
                  style={{
                    backgroundColor: `#${colorUniform.value}`,
                    opacity: colorUniform.hidden ? 0.4 : 1
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (!colorUniform.hidden) {
                      setActiveShaderColorIndex(activeShaderColorIndex === index ? null : index)
                    }
                  }}
                  title="Edit color"
                />
                <div className="fsp-input-group fsp-fill-hex-input">
                  <input
                    type="text"
                    className="fsp-input"
                    value={colorUniform.value}
                    onChange={(e) => updateShaderColor(colorUniform.name, e.target.value)}
                    onFocus={handleInputFocus}
                    style={{ opacity: colorUniform.hidden ? 0.4 : 1 }}
                  />
                </div>
                <div className="fsp-input-group fsp-fill-opacity-input">
                  <input
                    type="number"
                    className="fsp-input"
                    value={100}
                    onFocus={handleInputFocus}
                    readOnly
                    style={{ opacity: colorUniform.hidden ? 0.4 : 1 }}
                  />
                  <span className="fsp-input-suffix" style={{ opacity: colorUniform.hidden ? 0.4 : 1 }}>%</span>
                </div>
                <button
                  className="fsp-icon-btn-sm"
                  onClick={() => toggleShaderColorVisibility(colorUniform.name)}
                  title={colorUniform.hidden ? "Show color" : "Hide color"}
                >
                  <img
                    src={colorUniform.hidden ? EyeOffIcon : EyeIcon}
                    alt="Toggle visibility"
                    width="14"
                    height="14"
                  />
                </button>
                <button
                  className="fsp-icon-btn-sm fsp-remove-btn"
                  onClick={() => {
                    // Remove this color by resetting to white or removing shader if last color
                    if (shaderColorUniforms.length === 1) {
                      removeShader()
                    } else {
                      updateShaderColor(colorUniform.name, 'FFFFFF')
                    }
                  }}
                  title="Remove color"
                >
                  <img src={MinusIcon} alt="Remove" width="14" height="14" />
                </button>
              </div>
            ))}
            {/* Color picker for selected shader color */}
            {activeShaderColorIndex !== null && shaderColorUniforms[activeShaderColorIndex] && (
              <ColorPicker
                color={shaderColorUniforms[activeShaderColorIndex].value}
                opacity={100}
                onColorChange={(hex) => updateShaderColor(shaderColorUniforms[activeShaderColorIndex].name, hex)}
                onOpacityChange={() => {}}
                onClose={() => setActiveShaderColorIndex(null)}
              />
            )}
          </>
        ) : (
          <>
            {/* Regular Fill Row - show swatch with appropriate styling */}
            <div className="fsp-fill-row">
              <button
                className={gradient ? "fsp-gradient-preview-swatch" : "fsp-color-swatch"}
                style={gradient ? {
                  background: `linear-gradient(${gradient.angle}deg, ${gradient.stops.map(s => {
                    const opacity = s.opacity ?? 1
                    const rgb = hexToRgb(s.color)
                    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity}) ${s.position * 100}%`
                  }).join(', ')})`
                } : { backgroundColor: `#${fillColor}` }}
                onClick={(e) => { e.stopPropagation(); setShowColorPicker(!showColorPicker) }}
                title={gradient ? "Edit gradient" : "Edit fill color"}
                aria-label={gradient ? "Gradient fill" : "Fill color"}
              />
              {!gradient ? (
                <>
                  <div className="fsp-input-group fsp-fill-hex-input">
                    <input type="text" className="fsp-input" value={fillColor} onChange={(e) => updateFillColor(e.target.value)} onFocus={handleInputFocus} />
                  </div>
                  <div className="fsp-input-group fsp-fill-opacity-input">
                    <input type="number" className="fsp-input" value={fillOpacity} onChange={(e) => updateFillOpacity(e.target.value)} onFocus={handleInputFocus} />
                    <span className="fsp-input-suffix">%</span>
                  </div>
                </>
              ) : (
                <div className="fsp-input-group fsp-gradient-angle-input">
                  <input
                    type="number"
                    className="fsp-input"
                    value={Math.round(gradient.angle)}
                    onChange={(e) => updateGradientAngle(e.target.value)}
                    onFocus={handleInputFocus}
                    min="0"
                    max="360"
                  />
                  <span className="fsp-input-suffix">°</span>
                </div>
              )}
              <button className="fsp-icon-btn-sm">
                <img src={EyeIcon} alt="Toggle visibility" width="14" height="14" />
              </button>
              <button
                className="fsp-icon-btn-sm fsp-remove-btn"
                onClick={gradient ? removeGradient : undefined}
                title={gradient ? "Remove gradient" : "Remove fill"}
              >
                <img src={MinusIcon} alt="Remove" width="14" height="14" />
              </button>
            </div>

            {/* Unified Color/Gradient Picker Panel */}
            {showColorPicker && isCustomShapeSelected && (
              <ColorPicker
                color={fillColor}
                opacity={fillOpacity}
                onColorChange={updateFillColor}
                onOpacityChange={updateFillOpacity}
                onClose={() => setShowColorPicker(false)}
                showToggle={true}
                isGradientMode={!!gradient}
                onToggleMode={(isGradient) => {
                  if (isGradient && !gradient) {
                    addGradient()
                  } else if (!isGradient && gradient) {
                    removeGradient()
                  }
                }}
                gradient={gradient}
                onAngleChange={updateGradientAngle}
                onStopUpdate={updateGradientStop}
                onAddStop={addGradientStop}
                onDeleteStop={deleteGradientStop}
                onReverseGradient={reverseGradient}
              />
            )}

            {/* Simple Color Picker for non-custom shapes */}
            {showColorPicker && !isCustomShapeSelected && (
              <ColorPicker
                color={fillColor}
                opacity={fillOpacity}
                onColorChange={updateFillColor}
                onOpacityChange={updateFillOpacity}
                onClose={() => setShowColorPicker(false)}
              />
            )}
          </>
        )}
      </div>

      {/* Stroke - Figma-like collapsible for custom shapes */}
      {isCustomShapeSelected && (
        <>
          {strokeWeight === 0 ? (
            // Collapsed state - show "Stroke" with + button
            <div className="fsp-section fsp-fill-section">
              <div className="fsp-section-header">
                <div className="fsp-section-title">Stroke</div>
                <button 
                  className="fsp-icon-btn-sm"
                  onClick={() => {
                    updateStrokeWeight(1)
                    setStrokeExpanded(true)
                  }}
                >
                  <img src={PlusIcon} alt="Add stroke" width="14" height="14" />
                </button>
              </div>
            </div>
          ) : (
            // Expanded state - show controls with proper section padding
            <div className="fsp-section fsp-fill-section">
              <div className="fsp-section-title">Stroke</div>
              <div className="fsp-fill-row">
                <button 
                  className="fsp-color-swatch" 
                  style={{ backgroundColor: `#${strokeColor}` }} 
                  onClick={(e) => { e.stopPropagation(); setShowStrokeColorPicker(!showStrokeColorPicker) }} 
                  title="Edit stroke color" 
                  aria-label="Stroke color" 
                />
                <div className="fsp-input-group fsp-fill-hex-input">
                  <input 
                    type="text" 
                    className="fsp-input" 
                    value={strokeColor} 
                    onChange={(e) => updateStrokeColor(e.target.value)} 
                    onFocus={handleInputFocus} 
                  />
                </div>
                <div className="fsp-input-group fsp-fill-opacity-input">
                  <input 
                    type="number" 
                    className="fsp-input" 
                    value={strokeOpacity} 
                    onChange={(e) => updateStrokeOpacity(e.target.value)} 
                    onFocus={handleInputFocus} 
                  />
                  <span className="fsp-input-suffix">%</span>
                </div>
                <button className="fsp-icon-btn-sm">
                  <img src={EyeIcon} alt="Toggle visibility" width="14" height="14" />
                </button>
                <button 
                  className="fsp-icon-btn-sm fsp-remove-btn"
                  onClick={() => updateStrokeWeight(0)}
                  title="Remove stroke"
                >
                  <img src={MinusIcon} alt="Remove stroke" width="14" height="14" />
                </button>
              </div>
              {/* Stroke size row */}
              <div className="fsp-input-row" style={{ marginTop: '8px' }}>
                <div className="fsp-input-group fsp-stroke-size-input">
                  <input 
                    type="number" 
                    className="fsp-input" 
                    value={strokeWeight} 
                    onChange={(e) => updateStrokeWeight(e.target.value)} 
                    onFocus={handleInputFocus}
                    min="1"
                    step="1"
                  />
                </div>
              </div>
              {/* Stroke Color Picker Panel */}
              {showStrokeColorPicker && (
                <ColorPicker
                  color={strokeColor}
                  opacity={strokeOpacity}
                  onColorChange={updateStrokeColor}
                  onOpacityChange={updateStrokeOpacity}
                  onClose={() => setShowStrokeColorPicker(false)}
                />
              )}
            </div>
          )}
        </>
      )}
      
      {/* Stroke - placeholder for non-custom shapes */}
      {!isCustomShapeSelected && (
        <div className="fsp-section fsp-fill-section">
          <div className="fsp-section-header">
            <div className="fsp-section-title">Stroke</div>
            <button className="fsp-icon-btn-sm">
              <img src={PlusIcon} alt="Add stroke" width="14" height="14" />
            </button>
          </div>
        </div>
      )}

      {/* Shaders Section - only for custom shapes */}
      {isCustomShapeSelected && (
        <>
          {!shader?.enabled ? (
            // No shader - show header with + button
            <div className="fsp-section fsp-fill-section">
              <div className="fsp-section-header">
                <div className="fsp-section-title">Shaders</div>
                <button className="fsp-icon-btn-sm" onClick={addShader}>
                  <img src={PlusIcon} alt="Add shader" width="14" height="14" />
                </button>
              </div>
            </div>
          ) : (
            // Shader active - show controls with - button
            <div className="fsp-section fsp-fill-section">
              <div className="fsp-section-title">Shaders</div>

              {/* Preset Row */}
              <div className="fsp-fill-row">
                <button
                  className="fsp-shader-preset-swatch"
                  style={{ background: getPresetPreviewGradient(shader.preset) }}
                  onClick={() => setShowShaderPresetModal(true)}
                  title="Change shader preset"
                />
                <span className="fsp-preset-name">{getPresetDisplayName(shader.preset)}</span>
                <button
                  className="fsp-icon-btn-sm"
                  onClick={() => setShowShaderCodeEditor(!showShaderCodeEditor)}
                  title="Custom GLSL code"
                >
                  <img src={CodeIcon} alt="Code editor" width="14" height="14" />
                </button>
                <button className="fsp-icon-btn-sm fsp-remove-btn" onClick={removeShader}>
                  <img src={MinusIcon} alt="Remove shader" width="14" height="14" />
                </button>
              </div>

              {/* Parameters (non-color uniforms only) */}
              <ShaderPanel
                shaderConfig={shader}
                onChange={updateShader}
              />

              {/* Custom Code Editor */}
              {showShaderCodeEditor && (
                <div className="fsp-shader-code-editor">
                  <ShaderCodeEditor
                    customGLSL={shader?.customGLSL}
                    onCodeChange={handleShaderCodeChange}
                    alwaysExpanded={true}
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Shader Preset Modal */}
      {showShaderPresetModal && (
        <ShaderPresetModal
          selectedPreset={shader?.preset}
          onSelectPreset={handleSelectShaderPreset}
          onClose={() => setShowShaderPresetModal(false)}
        />
      )}

      {/* Effects Section - only for custom shapes */}
      {isCustomShapeSelected && (
        <div className="fsp-section fsp-effects-section">
          <div
            className="fsp-section-header fsp-collapsible-header"
            onClick={() => setEffectsSectionExpanded(!effectsSectionExpanded)}
          >
            <div className="fsp-section-title">Effects</div>
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="currentColor"
              style={{
                transform: effectsSectionExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
                opacity: 0.6,
              }}
            >
              <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          </div>
          {effectsSectionExpanded && (
            <EffectsPanel
              effects={effects}
              onChange={updateEffects}
            />
          )}
        </div>
      )}

    </div>
  )
}
