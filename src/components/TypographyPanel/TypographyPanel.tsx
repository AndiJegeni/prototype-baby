import { useState, useCallback } from 'react'
import { FontSelector } from './FontSelector'
import { FontWeightSelector } from './FontWeightSelector'
import { findNearestWeight } from '../../typography'
import { TextAlign, VerticalAlign } from '../../shapes/customShapeTypes'
import './TypographyPanel.css'

// Icons
import AlignLeftIcon from '../../icons/align left.svg'
import AlignCenterHIcon from '../../icons/align horizontally centered.svg'
import AlignRightIcon from '../../icons/align right.svg'
import AlignTopIcon from '../../icons/align top.svg'
import AlignCenterVIcon from '../../icons/align vertically centered.svg'
import AlignBottomIcon from '../../icons/align bottom.svg'

interface TypographyPanelProps {
  fontFamily: string
  fontSize: number
  fontWeight: number
  lineHeight: number
  letterSpacing: number
  textAlign: TextAlign
  verticalAlign: VerticalAlign
  onFontFamilyChange: (value: string) => void
  onFontSizeChange: (value: number) => void
  onFontWeightChange: (value: number) => void
  onLineHeightChange: (value: number) => void
  onLetterSpacingChange: (value: number) => void
  onTextAlignChange: (value: TextAlign) => void
  onVerticalAlignChange: (value: VerticalAlign) => void
  disabled?: boolean
}

export function TypographyPanel({
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  letterSpacing,
  textAlign,
  verticalAlign,
  onFontFamilyChange,
  onFontSizeChange,
  onFontWeightChange,
  onLineHeightChange,
  onLetterSpacingChange,
  onTextAlignChange,
  onVerticalAlignChange,
  disabled = false,
}: TypographyPanelProps) {
  // Handle font family change - snap weight to nearest available
  const handleFontFamilyChange = useCallback((newFamily: string) => {
    onFontFamilyChange(newFamily)
    // Snap weight to nearest available for the new font
    const nearestWeight = findNearestWeight(newFamily, fontWeight)
    if (nearestWeight !== fontWeight) {
      onFontWeightChange(nearestWeight)
    }
  }, [fontWeight, onFontFamilyChange, onFontWeightChange])

  // Local state for input editing
  const [editingFontSize, setEditingFontSize] = useState(false)
  const [editingLineHeight, setEditingLineHeight] = useState(false)
  const [editingLetterSpacing, setEditingLetterSpacing] = useState(false)
  const [localFontSize, setLocalFontSize] = useState(String(fontSize))
  const [localLineHeight, setLocalLineHeight] = useState(String(lineHeight))
  const [localLetterSpacing, setLocalLetterSpacing] = useState(String(letterSpacing))

  // Commit font size
  const commitFontSize = () => {
    const num = parseFloat(localFontSize)
    if (!isNaN(num) && num > 0) {
      onFontSizeChange(Math.max(1, Math.min(999, num)))
    } else {
      setLocalFontSize(String(fontSize))
    }
    setEditingFontSize(false)
  }

  // Commit line height
  const commitLineHeight = () => {
    const num = parseFloat(localLineHeight)
    if (!isNaN(num) && num > 0) {
      onLineHeightChange(Math.max(0.5, Math.min(10, num)))
    } else {
      setLocalLineHeight(String(lineHeight))
    }
    setEditingLineHeight(false)
  }

  // Commit letter spacing
  const commitLetterSpacing = () => {
    const num = parseFloat(localLetterSpacing)
    if (!isNaN(num)) {
      onLetterSpacingChange(Math.max(-10, Math.min(50, num)))
    } else {
      setLocalLetterSpacing(String(letterSpacing))
    }
    setEditingLetterSpacing(false)
  }

  // Update local state when props change (not while editing)
  if (!editingFontSize && String(fontSize) !== localFontSize) {
    setLocalFontSize(String(fontSize))
  }
  if (!editingLineHeight && String(lineHeight) !== localLineHeight) {
    setLocalLineHeight(String(lineHeight))
  }
  if (!editingLetterSpacing && String(letterSpacing) !== localLetterSpacing) {
    setLocalLetterSpacing(String(letterSpacing))
  }

  return (
    <div className="tp-panel">
      {/* Row 1: Font Family */}
      <div className="tp-row tp-font-row">
        <FontSelector
          value={fontFamily}
          onChange={handleFontFamilyChange}
          disabled={disabled}
        />
      </div>

      {/* Row 2: Font Weight + Font Size */}
      <div className="tp-row tp-weight-size-row">
        <FontWeightSelector
          fontFamily={fontFamily}
          value={fontWeight}
          onChange={onFontWeightChange}
          disabled={disabled}
        />
        <div className="tp-input-group tp-fontsize-input">
          <input
            type="text"
            className="tp-input"
            value={editingFontSize ? localFontSize : fontSize}
            onChange={(e) => {
              setEditingFontSize(true)
              setLocalFontSize(e.target.value)
            }}
            onFocus={(e) => {
              setEditingFontSize(true)
              e.target.select()
            }}
            onBlur={commitFontSize}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitFontSize()
              if (e.key === 'Escape') {
                setLocalFontSize(String(fontSize))
                setEditingFontSize(false)
              }
            }}
            disabled={disabled}
          />
          <span className="tp-input-suffix">px</span>
        </div>
      </div>

      {/* Row 3: Line Height + Letter Spacing */}
      <div className="tp-row tp-spacing-row">
        <div className="tp-input-group tp-lineheight-input">
          <span className="tp-input-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 10H3M21 6H3M21 14H3M21 18H3" />
            </svg>
          </span>
          <input
            type="text"
            className="tp-input"
            value={editingLineHeight ? localLineHeight : lineHeight}
            onChange={(e) => {
              setEditingLineHeight(true)
              setLocalLineHeight(e.target.value)
            }}
            onFocus={(e) => {
              setEditingLineHeight(true)
              e.target.select()
            }}
            onBlur={commitLineHeight}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitLineHeight()
              if (e.key === 'Escape') {
                setLocalLineHeight(String(lineHeight))
                setEditingLineHeight(false)
              }
            }}
            disabled={disabled}
            title="Line Height"
          />
        </div>
        <div className="tp-input-group tp-letterspacing-input">
          <span className="tp-input-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 8l4 4-4 4M7 8l-4 4 4 4M14 4l-4 16" />
            </svg>
          </span>
          <input
            type="text"
            className="tp-input"
            value={editingLetterSpacing ? localLetterSpacing : letterSpacing}
            onChange={(e) => {
              setEditingLetterSpacing(true)
              setLocalLetterSpacing(e.target.value)
            }}
            onFocus={(e) => {
              setEditingLetterSpacing(true)
              e.target.select()
            }}
            onBlur={commitLetterSpacing}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitLetterSpacing()
              if (e.key === 'Escape') {
                setLocalLetterSpacing(String(letterSpacing))
                setEditingLetterSpacing(false)
              }
            }}
            disabled={disabled}
            title="Letter Spacing"
          />
          <span className="tp-input-suffix">px</span>
        </div>
      </div>

      {/* Row 4: Alignment */}
      <div className="tp-row tp-align-row">
        {/* Horizontal alignment */}
        <div className="tp-button-group tp-halign-group">
          <button
            className={`tp-align-btn ${textAlign === 'left' ? 'active' : ''}`}
            onClick={() => onTextAlignChange('left')}
            disabled={disabled}
            title="Align Left"
          >
            <img src={AlignLeftIcon} alt="Left" width="14" height="14" />
          </button>
          <button
            className={`tp-align-btn ${textAlign === 'center' ? 'active' : ''}`}
            onClick={() => onTextAlignChange('center')}
            disabled={disabled}
            title="Align Center"
          >
            <img src={AlignCenterHIcon} alt="Center" width="14" height="14" />
          </button>
          <button
            className={`tp-align-btn ${textAlign === 'right' ? 'active' : ''}`}
            onClick={() => onTextAlignChange('right')}
            disabled={disabled}
            title="Align Right"
          >
            <img src={AlignRightIcon} alt="Right" width="14" height="14" />
          </button>
          <button
            className={`tp-align-btn ${textAlign === 'justify' ? 'active' : ''}`}
            onClick={() => onTextAlignChange('justify')}
            disabled={disabled}
            title="Justify"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 10H3M21 6H3M21 14H3M21 18H3" />
            </svg>
          </button>
        </div>

        {/* Vertical alignment */}
        <div className="tp-button-group tp-valign-group">
          <button
            className={`tp-align-btn ${verticalAlign === 'top' ? 'active' : ''}`}
            onClick={() => onVerticalAlignChange('top')}
            disabled={disabled}
            title="Align Top"
          >
            <img src={AlignTopIcon} alt="Top" width="14" height="14" />
          </button>
          <button
            className={`tp-align-btn ${verticalAlign === 'middle' ? 'active' : ''}`}
            onClick={() => onVerticalAlignChange('middle')}
            disabled={disabled}
            title="Align Middle"
          >
            <img src={AlignCenterVIcon} alt="Middle" width="14" height="14" />
          </button>
          <button
            className={`tp-align-btn ${verticalAlign === 'bottom' ? 'active' : ''}`}
            onClick={() => onVerticalAlignChange('bottom')}
            disabled={disabled}
            title="Align Bottom"
          >
            <img src={AlignBottomIcon} alt="Bottom" width="14" height="14" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default TypographyPanel
