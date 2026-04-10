import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { POPULAR_FONTS } from '../../typography'
import { useFontLoader, useRecentFonts } from '../../typography/useFontLoader'
import './TypographyPanel.css'

interface FontSelectorProps {
  value: string
  onChange: (fontFamily: string) => void
  disabled?: boolean
}

export function FontSelector({ value, onChange, disabled }: FontSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { recentFonts, addRecentFont } = useRecentFonts()

  // Load current font
  const { isLoaded: currentFontLoaded } = useFontLoader(value)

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

  // Position dropdown to the left of the sidebar (like color picker)
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setDropdownPosition({
        top: rect.top,
        left: 0, // not used — positioned via right
      })
    }
  }, [isOpen])

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 0)
    }
  }, [isOpen])

  // Filter fonts based on search only (no categories)
  const filteredFonts = POPULAR_FONTS.filter(font => {
    return font.family.toLowerCase().includes(searchQuery.toLowerCase())
  })

  // Handle font selection
  const handleSelectFont = useCallback((fontFamily: string) => {
    onChange(fontFamily)
    addRecentFont(fontFamily)
    setIsOpen(false)
    setSearchQuery('')
  }, [onChange, addRecentFont])

  // Get display name (truncate if too long)
  const displayName = value.length > 20 ? value.slice(0, 18) + '...' : value

  return (
    <div className="tp-font-selector">
      <button
        ref={buttonRef}
        className="tp-font-selector-button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        title={value}
      >
        <span
          className="tp-font-selector-preview"
          style={{ fontFamily: currentFontLoaded ? `"${value}", sans-serif` : 'inherit' }}
        >
          {displayName}
        </span>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
          <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          className="tp-font-dropdown"
          style={{
            position: 'fixed',
            top: dropdownPosition.top,
            right: 252,
            zIndex: 10000,
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="tp-font-dropdown-header">
            <span className="tp-font-dropdown-title">Fonts</span>
            <button
              className="tp-font-dropdown-close"
              onClick={() => setIsOpen(false)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          {/* Search */}
          <div className="tp-font-search">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search fonts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="tp-font-search-input"
            />
          </div>

          {/* Recent fonts */}
          {recentFonts.length > 0 && !searchQuery && (
            <div className="tp-font-section">
              <div className="tp-font-section-title">Recent</div>
              <div className="tp-font-list">
                {recentFonts.slice(0, 5).map(fontFamily => (
                  <FontItem
                    key={`recent-${fontFamily}`}
                    fontFamily={fontFamily}
                    isSelected={fontFamily === value}
                    onClick={() => handleSelectFont(fontFamily)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* All fonts */}
          <div className="tp-font-section">
            {recentFonts.length > 0 && !searchQuery && (
              <div className="tp-font-section-title">All Fonts</div>
            )}
            <div className="tp-font-list">
              {filteredFonts.map(font => (
                <FontItem
                  key={font.family}
                  fontFamily={font.family}
                  isSelected={font.family === value}
                  onClick={() => handleSelectFont(font.family)}
                />
              ))}
              {filteredFonts.length === 0 && (
                <div className="tp-font-empty">No fonts found</div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

// Individual font item with lazy loading
interface FontItemProps {
  fontFamily: string
  isSelected: boolean
  onClick: () => void
}

function FontItem({ fontFamily, isSelected, onClick }: FontItemProps) {
  const [isHovered, setIsHovered] = useState(false)
  const { isLoaded, isLoading, loadFont } = useFontLoader(fontFamily)

  // Load font on hover
  const handleMouseEnter = () => {
    setIsHovered(true)
    if (!isLoaded && !isLoading) {
      loadFont(fontFamily)
    }
  }

  return (
    <button
      className={`tp-font-item ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span
        className="tp-font-item-name"
        style={{
          fontFamily: isLoaded ? `"${fontFamily}", sans-serif` : 'inherit',
        }}
      >
        {fontFamily}
      </span>
      {isSelected && (
        <svg className="tp-font-item-check" width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )}
    </button>
  )
}

export default FontSelector
