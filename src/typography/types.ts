// Typography types for the rich text and font system

export interface FontVariant {
  weight: number
  style: 'normal' | 'italic'
}

export interface FontMetadata {
  family: string
  category: 'sans-serif' | 'serif' | 'display' | 'handwriting' | 'monospace'
  variants: FontVariant[]
  subsets: string[]
}

export interface FontCategory {
  id: string
  label: string
  fonts: string[]
}

// Rich text types for TipTap integration
export type RichTextMarkType = 'bold' | 'italic' | 'underline' | 'strike' | 'textStyle'

export interface RichTextMarkAttrs {
  fontFamily?: string
  fontSize?: number
  fontWeight?: number
  color?: string
}

export interface RichTextMark {
  type: RichTextMarkType
  attrs?: RichTextMarkAttrs
}

export interface RichTextNode {
  type: 'text' | 'paragraph' | 'hardBreak' | 'doc'
  text?: string
  marks?: RichTextMark[]
  content?: RichTextNode[]
}

// Typography properties for shapes
export interface TypographyProps {
  fontFamily: string
  fontSize: number
  fontWeight: number
  lineHeight: number
  letterSpacing: number
  textAlign: 'left' | 'center' | 'right' | 'justify'
  verticalAlign: 'top' | 'middle' | 'bottom'
}

export const DEFAULT_TYPOGRAPHY: TypographyProps = {
  fontFamily: 'Inter',
  fontSize: 24,
  fontWeight: 400,
  lineHeight: 1.35,
  letterSpacing: 0,
  textAlign: 'left',
  verticalAlign: 'middle',
}

// Font weight names mapping
export const FONT_WEIGHT_NAMES: Record<number, string> = {
  100: 'Thin',
  200: 'Extra Light',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'Semi Bold',
  700: 'Bold',
  800: 'Extra Bold',
  900: 'Black',
}

// Common font weights
export const STANDARD_FONT_WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900]
