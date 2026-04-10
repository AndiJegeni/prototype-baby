// Custom shape type definitions for tldraw shapes
import { TLBaseShape, T } from 'tldraw'

// Shader configuration for WebGL rendering inside shapes
export interface ShaderUniform {
  type: 'float' | 'vec2' | 'vec3' | 'color'
  value: number | number[] | string
  min?: number
  max?: number
  label?: string
}

export interface ShaderConfig {
  enabled: boolean
  preset?: string // e.g., 'fluid-plasma', 'noise-simplex', 'gradient-rainbow'
  customGLSL?: {
    fragmentShader: string
    vertexShader?: string
  }
  uniforms: Record<string, ShaderUniform>
  animation: {
    enabled: boolean
    playing: boolean
    speed: number // multiplier, 1.0 = normal speed
  }
}

// Effect configuration for stackable visual effects
export type EffectType = 'innerShadow' | 'dropShadow' | 'layerBlur' | 'backgroundBlur' | 'noise'

export interface EffectConfig {
  id: string // For reordering and identification
  type: EffectType
  enabled: boolean
  params: Record<string, number | string | boolean>
}

// Default shader configuration
export const DEFAULT_SHADER_CONFIG: ShaderConfig = {
  enabled: false,
  uniforms: {},
  animation: {
    enabled: false,
    playing: false,
    speed: 1.0,
  },
}

// Effect parameter defaults
export const EFFECT_DEFAULTS: Record<EffectType, Record<string, number | string | boolean>> = {
  innerShadow: {
    color: '000000',
    blur: 10,
    offsetX: 0,
    offsetY: 4,
    spread: 0,
    opacity: 50,
  },
  dropShadow: {
    color: '000000',
    blur: 10,
    offsetX: 0,
    offsetY: 4,
    spread: 0,
    opacity: 50,
  },
  layerBlur: {
    radius: 10,
  },
  backgroundBlur: {
    radius: 10,
    saturation: 100,
  },
  noise: {
    amount: 20,
    scale: 1,
    monochrome: true,
  },
}

export interface CustomShapeMeta {
  fillColor?: string // hex without #
  fillOpacity?: number // 0-100
  strokeColor?: string
  strokeWidth?: number
  strokeWeight?: number
  strokeOpacity?: number // 0-100
  visible?: boolean
  blendMode?: string
  sides?: number // For polygon shapes
  cornerRadius?: number // For rectangle shapes
  gradient?: {
    type: 'linear'
    angle: number // degrees
    stops: Array<{ color: string; position: number; opacity?: number }> // position: 0-1, opacity: 0-1
  }
  // WebGL shader configuration
  shader?: ShaderConfig
  // Stackable visual effects (inner shadow, drop shadow, blur, noise)
  effects?: EffectConfig[]
}

export const DEFAULT_SHAPE_META: CustomShapeMeta = {
  fillColor: 'FFFFFF',
  fillOpacity: 100,
  strokeColor: '1A1A1A',
  strokeWidth: 0,
  strokeWeight: 0,
  strokeOpacity: 100,
  visible: true,
  blendMode: 'normal',
  cornerRadius: 0,
}

// Custom shape props - shared by most custom shapes
export const customShapeProps = {
  w: T.number,
  h: T.number,
}

// Custom polygon props - includes sides
export const customPolygonProps = {
  w: T.number,
  h: T.number,
  sides: T.number,
}

// Shape type definitions
export type CustomRectangleShape = TLBaseShape<
  'custom-rectangle',
  { w: number; h: number }
>

export type CustomCircleShape = TLBaseShape<
  'custom-circle',
  { w: number; h: number }
>

export type CustomTriangleShape = TLBaseShape<
  'custom-triangle',
  { w: number; h: number }
>

export type CustomPolygonShape = TLBaseShape<
  'custom-polygon',
  { w: number; h: number; sides: number }
>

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

// Custom text shape props - v2 with full typography support
export const customTextShapeProps = {
  w: T.number,
  text: T.string,
  richText: T.any.optional(),         // TipTap JSON document for rich text

  // Typography properties
  fontFamily: T.string,               // e.g., "Inter", "Roboto"
  fontSize: T.number,                 // Numeric px value
  fontWeight: T.number,               // 100-900
  lineHeight: T.number,               // Multiplier (e.g., 1.35)
  letterSpacing: T.number,            // px value for kerning
  textAlign: T.string,                // left|center|right|justify
  verticalAlign: T.string,            // top|middle|bottom

  autoSize: T.boolean,
  scale: T.number,
}

// Text alignment types
export type TextAlign = 'left' | 'center' | 'right' | 'justify'
export type VerticalAlign = 'top' | 'middle' | 'bottom'

export type CustomTextShape = TLBaseShape<
  'custom-text',
  {
    w: number
    text: string
    richText?: RichTextNode          // Optional rich text JSON

    // Typography properties
    fontFamily: string
    fontSize: number
    fontWeight: number
    lineHeight: number
    letterSpacing: number
    textAlign: TextAlign
    verticalAlign: VerticalAlign

    autoSize: boolean
    scale: number
  }
>

// Default typography values
export const DEFAULT_TEXT_TYPOGRAPHY = {
  fontFamily: 'Inter',
  fontSize: 24,
  fontWeight: 400,
  lineHeight: 1.35,
  letterSpacing: 0,
  textAlign: 'left' as TextAlign,
  verticalAlign: 'middle' as VerticalAlign,
}

// Legacy migration helpers
export const LEGACY_FONT_MIGRATION: Record<string, string> = {
  'draw': 'Caveat',
  'sans': 'Inter',
  'serif': 'Merriweather',
  'mono': 'JetBrains Mono',
}

export const LEGACY_SIZE_MIGRATION: Record<string, number> = {
  's': 18,
  'm': 24,
  'l': 36,
  'xl': 44,
}

// Legacy text alignment migration
export const LEGACY_ALIGN_MIGRATION: Record<string, TextAlign> = {
  'start': 'left',
  'middle': 'center',
  'end': 'right',
}
