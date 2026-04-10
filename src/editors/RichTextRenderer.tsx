import { useMemo, useEffect } from 'react'
import type { RichTextNode, RichTextMark } from '../shapes/customShapeTypes'
import { loadFont, getFontFamilyCSS } from '../typography'
import './RichTextEditor.css'

interface RichTextRendererProps {
  content: RichTextNode | string
  fontFamily?: string
  fontSize?: number
  fontWeight?: number
  lineHeight?: number
  letterSpacing?: number
  textColor?: string
  className?: string
}

export function RichTextRenderer({
  content,
  fontFamily = 'Inter',
  fontSize = 24,
  fontWeight = 400,
  lineHeight = 1.35,
  letterSpacing = 0,
  textColor = '#FFFFFF',
  className = '',
}: RichTextRendererProps) {
  // Load the base font
  useEffect(() => {
    loadFont(fontFamily)
  }, [fontFamily])

  // Collect all fonts used in the content and load them
  useEffect(() => {
    if (typeof content === 'string') return

    const fonts = new Set<string>()
    collectFonts(content, fonts)
    fonts.forEach(f => loadFont(f))
  }, [content])

  // Render content
  const rendered = useMemo(() => {
    if (typeof content === 'string') {
      return <span>{content}</span>
    }

    return renderNode(content)
  }, [content])

  return (
    <div
      className={`rich-text-renderer ${className}`}
      style={{
        fontFamily: getFontFamilyCSS(fontFamily),
        fontSize: `${fontSize}px`,
        fontWeight,
        lineHeight,
        letterSpacing: `${letterSpacing}px`,
        color: textColor,
      }}
    >
      {rendered}
    </div>
  )
}

// Collect all font families used in the content
function collectFonts(node: RichTextNode, fonts: Set<string>) {
  if (node.marks) {
    for (const mark of node.marks) {
      if (mark.type === 'textStyle' && mark.attrs?.fontFamily) {
        fonts.add(mark.attrs.fontFamily)
      }
    }
  }

  if (node.content) {
    for (const child of node.content) {
      collectFonts(child, fonts)
    }
  }
}

// Render a single node
function renderNode(node: RichTextNode, key?: string): React.ReactNode {
  switch (node.type) {
    case 'doc':
      return (
        <div key={key}>
          {node.content?.map((child, i) => renderNode(child, `${key || 'doc'}-${i}`))}
        </div>
      )

    case 'paragraph':
      return (
        <p key={key} style={{ margin: 0 }}>
          {node.content?.map((child, i) => renderNode(child, `${key || 'p'}-${i}`))}
          {/* Handle empty paragraphs */}
          {(!node.content || node.content.length === 0) && <br />}
        </p>
      )

    case 'text':
      return renderTextNode(node, key)

    case 'hardBreak':
      return <br key={key} />

    default:
      return null
  }
}

// Render a text node with marks
function renderTextNode(node: RichTextNode, key?: string): React.ReactNode {
  if (!node.text) return null

  let content: React.ReactNode = node.text

  // Apply marks in reverse order (inner marks first)
  const marks = node.marks || []
  for (let i = marks.length - 1; i >= 0; i--) {
    content = applyMark(content, marks[i], `${key}-mark-${i}`)
  }

  return <span key={key}>{content}</span>
}

// Apply a single mark to content
function applyMark(content: React.ReactNode, mark: RichTextMark, key: string): React.ReactNode {
  switch (mark.type) {
    case 'bold':
      return <strong key={key}>{content}</strong>

    case 'italic':
      return <em key={key}>{content}</em>

    case 'underline':
      return <u key={key}>{content}</u>

    case 'strike':
      return <s key={key}>{content}</s>

    case 'textStyle':
      const style: React.CSSProperties = {}
      if (mark.attrs?.fontFamily) {
        style.fontFamily = getFontFamilyCSS(mark.attrs.fontFamily)
      }
      if (mark.attrs?.fontSize) {
        style.fontSize = `${mark.attrs.fontSize}px`
      }
      if (mark.attrs?.fontWeight) {
        style.fontWeight = mark.attrs.fontWeight
      }
      if (mark.attrs?.color) {
        style.color = mark.attrs.color
      }
      return <span key={key} style={style}>{content}</span>

    default:
      return content
  }
}

export default RichTextRenderer
