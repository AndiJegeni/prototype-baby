import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { getFontWeights, FONT_WEIGHT_NAMES } from '../../typography'
import './TypographyPanel.css'

interface FontWeightSelectorProps {
  fontFamily: string
  value: number
  onChange: (weight: number) => void
  disabled?: boolean
}

export function FontWeightSelector({ fontFamily, value, onChange, disabled }: FontWeightSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Get available weights for the font
  const availableWeights = getFontWeights(fontFamily)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Position dropdown when opened
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setDropdownPosition({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      })
    }
  }, [isOpen])

  // Get weight name for display
  const getWeightName = (weight: number): string => {
    return FONT_WEIGHT_NAMES[weight] || `Weight ${weight}`
  }

  // Get short weight name for button
  const getShortWeightName = (weight: number): string => {
    const name = FONT_WEIGHT_NAMES[weight]
    if (!name) return String(weight)

    // Abbreviate common names
    const abbrevs: Record<string, string> = {
      'Thin': 'Thin',
      'Extra Light': 'ExLight',
      'Light': 'Light',
      'Regular': 'Regular',
      'Medium': 'Medium',
      'Semi Bold': 'SemiBd',
      'Bold': 'Bold',
      'Extra Bold': 'ExBold',
      'Black': 'Black',
    }
    return abbrevs[name] || name
  }

  const handleSelect = (weight: number) => {
    onChange(weight)
    setIsOpen(false)
  }

  return (
    <div className="tp-weight-selector">
      <button
        ref={buttonRef}
        className="tp-weight-selector-button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        title={`${getWeightName(value)} (${value})`}
      >
        <span className="tp-weight-selector-value">{getShortWeightName(value)}</span>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
          <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          className="tp-weight-dropdown"
          style={{
            position: 'fixed',
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            zIndex: 10000,
          }}
        >
          {availableWeights.map(weight => (
            <button
              key={weight}
              className={`tp-weight-item ${weight === value ? 'selected' : ''}`}
              onClick={() => handleSelect(weight)}
              style={{ fontWeight: weight }}
            >
              <span className="tp-weight-item-name">{getWeightName(weight)}</span>
              {weight === value ? (
                <svg className="tp-weight-item-check" width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : (
                <span className="tp-weight-item-number">{weight}</span>
              )}
            </button>
          ))}
          {availableWeights.length === 0 && (
            <div className="tp-weight-empty">No weights available</div>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}

export default FontWeightSelector
