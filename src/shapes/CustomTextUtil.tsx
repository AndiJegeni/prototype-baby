/* eslint-disable react-hooks/rules-of-hooks */
import React, { useEffect } from 'react'
import {
  ShapeUtil,
  TLOnResizeHandler,
  TLOnEditEndHandler,
  useValue,
  toDomPrecision,
  Rectangle2d,
  Vec,
  TLShapeUtilFlag,
  TextLabel,
} from 'tldraw'
import {
  CustomTextShape,
  customTextShapeProps,
  CustomShapeMeta,
  DEFAULT_SHAPE_META,
  DEFAULT_TEXT_TYPOGRAPHY,
  LEGACY_FONT_MIGRATION,
  LEGACY_SIZE_MIGRATION,
  LEGACY_ALIGN_MIGRATION,
  TextAlign,
  VerticalAlign,
} from './customShapeTypes'
import { loadFont, isFontLoaded, getFontFamilyCSS } from '../typography'

// Migration helper for legacy shapes
function migrateTextShape(shape: any): CustomTextShape {
  const props = shape.props || {}

  // Check if shape has old props (font preset instead of fontFamily)
  const needsMigration = typeof props.font === 'string' && ['draw', 'sans', 'serif', 'mono'].includes(props.font)

  if (!needsMigration) {
    return shape
  }

  // Migrate old props to new format
  const fontFamily = LEGACY_FONT_MIGRATION[props.font] || 'Inter'
  const fontSize = LEGACY_SIZE_MIGRATION[props.size] || 24
  const textAlign = LEGACY_ALIGN_MIGRATION[props.textAlign] || props.textAlign || 'left'

  return {
    ...shape,
    props: {
      w: props.w || 100,
      text: props.text || '',
      fontFamily,
      fontSize,
      fontWeight: DEFAULT_TEXT_TYPOGRAPHY.fontWeight,
      lineHeight: DEFAULT_TEXT_TYPOGRAPHY.lineHeight,
      letterSpacing: DEFAULT_TEXT_TYPOGRAPHY.letterSpacing,
      textAlign: textAlign as TextAlign,
      verticalAlign: DEFAULT_TEXT_TYPOGRAPHY.verticalAlign,
      autoSize: props.autoSize ?? true,
      scale: props.scale ?? 1,
    },
  }
}

export class CustomTextUtil extends ShapeUtil<CustomTextShape> {
  static override type = 'custom-text' as const
  static override props = customTextShapeProps

  // Migration for shapes from older versions
  static override migrations = {
    currentVersion: 1,
    migrators: {
      1: {
        up: (shape: any) => migrateTextShape(shape),
        down: (shape: any) => shape, // No downgrade needed
      },
    },
  }

  getDefaultProps(): CustomTextShape['props'] {
    return {
      w: 100,
      text: '',
      fontFamily: DEFAULT_TEXT_TYPOGRAPHY.fontFamily,
      fontSize: DEFAULT_TEXT_TYPOGRAPHY.fontSize,
      fontWeight: DEFAULT_TEXT_TYPOGRAPHY.fontWeight,
      lineHeight: DEFAULT_TEXT_TYPOGRAPHY.lineHeight,
      letterSpacing: DEFAULT_TEXT_TYPOGRAPHY.letterSpacing,
      textAlign: DEFAULT_TEXT_TYPOGRAPHY.textAlign,
      verticalAlign: DEFAULT_TEXT_TYPOGRAPHY.verticalAlign,
      autoSize: true,
      scale: 1,
    }
  }

  // Helper to get meta with defaults
  private getMeta(shape: CustomTextShape): CustomShapeMeta {
    return {
      ...DEFAULT_SHAPE_META,
      fillColor: 'FFFFFF', // Default text to white
      ...(shape.meta as CustomShapeMeta),
    }
  }

  private getTextSize(shape: CustomTextShape) {
    const { fontFamily, text, autoSize, fontSize, w, lineHeight, letterSpacing } = shape.props
    const minWidth = autoSize ? 16 : Math.max(16, w)

    const cw = autoSize ? null : Math.floor(Math.max(minWidth, w))

    // Use the Google Font family with fallbacks
    const fontFamilyCSS = getFontFamilyCSS(fontFamily)

    const result = this.editor.textMeasure.measureText(text, {
      fontFamily: fontFamilyCSS,
      fontSize: fontSize,
      lineHeight: lineHeight,
      fontWeight: String(shape.props.fontWeight),
      maxWidth: cw,
    })

    // Apply letter spacing to width calculation
    if (letterSpacing !== 0 && text.length > 0) {
      result.w += letterSpacing * (text.length - 1)
    }

    if (autoSize) {
      result.w += 1
    }

    return {
      width: Math.max(minWidth, result.w),
      height: Math.max(fontSize, result.h),
    }
  }

  getGeometry(shape: CustomTextShape) {
    const { scale } = shape.props
    const { width, height } = this.getTextSize(shape)
    return new Rectangle2d({
      width: width * scale,
      height: height * scale,
      isFilled: true,
      isLabel: true,
    })
  }

  override canEdit = () => true
  override isAspectRatioLocked: TLShapeUtilFlag<CustomTextShape> = () => true

  override component(shape: CustomTextShape) {
    const {
      id,
      props: {
        fontFamily,
        fontSize,
        fontWeight,
        lineHeight,
        letterSpacing,
        text,
        scale,
        textAlign,
        verticalAlign,
      },
    } = shape

    const { width, height } = this.getTextSize(shape)
    const isSelected = shape.id === this.editor.getOnlySelectedShapeId()

    // Load the font if not already loaded
    useEffect(() => {
      if (!isFontLoaded(fontFamily)) {
        loadFont(fontFamily).then(() => {
          // Force re-render after font loads
          this.editor.updateShape({
            id: shape.id,
            type: shape.type,
            props: { ...shape.props },
          })
        })
      }
    }, [fontFamily])

    // Get custom fill color from meta
    const fillColor = useValue('fillColor', () => {
      const s = this.editor.getShape(shape.id) as CustomTextShape
      const meta = this.getMeta(s || shape)
      return meta.fillColor || 'FFFFFF'
    }, [this.editor, shape.id])

    // Get stroke properties from meta
    const strokeColor = useValue('strokeColor', () => {
      const s = this.editor.getShape(shape.id) as CustomTextShape
      const meta = this.getMeta(s || shape)
      return meta.strokeColor || '000000'
    }, [this.editor, shape.id])

    const strokeWeight = useValue('strokeWeight', () => {
      const s = this.editor.getShape(shape.id) as CustomTextShape
      const meta = this.getMeta(s || shape)
      return meta.strokeWeight ?? 0
    }, [this.editor, shape.id])

    const strokeOpacity = useValue('strokeOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomTextShape
      const meta = this.getMeta(s || shape)
      return meta.strokeOpacity ?? 1
    }, [this.editor, shape.id])

    // Build text stroke style
    const hasStroke = strokeWeight > 0
    const textStrokeStyle: React.CSSProperties = hasStroke
      ? {
          WebkitTextStroke: `${strokeWeight}px rgba(${parseInt(strokeColor.slice(0, 2), 16)}, ${parseInt(strokeColor.slice(2, 4), 16)}, ${parseInt(strokeColor.slice(4, 6), 16)}, ${strokeOpacity})`,
          paintOrder: 'stroke fill',
        }
      : {}

    // Map textAlign to tldraw's align values
    const alignMap: Record<string, 'start' | 'middle' | 'end'> = {
      'left': 'start',
      'center': 'middle',
      'right': 'end',
      'justify': 'start', // justify falls back to start for tldraw
    }
    const tldrawAlign = alignMap[textAlign] || 'start'

    // Get CSS font family with fallbacks
    const fontFamilyCSS = getFontFamilyCSS(fontFamily)

    return (
      <div
        style={{
          ...textStrokeStyle,
          width: width * scale,
          height: height * scale,
          letterSpacing: letterSpacing !== 0 ? `${letterSpacing}px` : undefined,
          fontFamily: fontFamilyCSS,
        }}
      >
        <TextLabel
          id={id}
          type="custom-text"
          font="sans" // Placeholder, we override with style
          fontSize={fontSize}
          lineHeight={lineHeight}
          align={tldrawAlign}
          verticalAlign={verticalAlign}
          text={text}
          labelColor={`#${fillColor}`}
          isSelected={isSelected}
          textWidth={width}
          textHeight={height}
          wrap
          classNamePrefix="tl-text-shape"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            fontFamily: fontFamilyCSS,
            fontWeight: fontWeight,
            letterSpacing: letterSpacing !== 0 ? `${letterSpacing}px` : undefined,
          }}
        />
      </div>
    )
  }

  indicator(shape: CustomTextShape) {
    const { width, height } = this.getTextSize(shape)
    const scale = shape.props.scale
    if (shape.props.autoSize && this.editor.getEditingShapeId() === shape.id) return null
    return <rect width={toDomPrecision(width * scale)} height={toDomPrecision(height * scale)} />
  }

  override onResize: TLOnResizeHandler<CustomTextShape> = (shape, info) => {
    const { newPoint, initialBounds, initialShape, scaleX, handle } = info

    if (info.mode === 'scale_shape' || (handle !== 'right' && handle !== 'left')) {
      const prevWidth = initialShape.props.w * initialShape.props.scale
      const prevHeight = this.getTextSize(initialShape).height * initialShape.props.scale
      const nextWidth = prevWidth * info.scaleX
      const nextHeight = prevHeight * info.scaleY
      const scaledWidth = nextWidth / initialShape.props.w
      const scaledHeight = nextHeight / this.getTextSize(initialShape).height
      const nextScale = Math.min(scaledWidth, scaledHeight)

      return {
        id: shape.id,
        type: shape.type,
        x: info.newPoint.x,
        y: info.newPoint.y,
        props: {
          scale: nextScale,
        },
      }
    } else {
      const nextWidth = Math.max(1, Math.abs(initialBounds.width * scaleX))
      const { x, y } =
        scaleX < 0 ? Vec.Sub(newPoint, Vec.FromAngle(shape.rotation).mul(nextWidth)) : newPoint

      return {
        id: shape.id,
        type: shape.type,
        x,
        y,
        props: {
          w: nextWidth / initialShape.props.scale,
          autoSize: false,
        },
      }
    }
  }

  override onEditEnd: TLOnEditEndHandler<CustomTextShape> = (shape) => {
    const {
      id,
      type,
      props: { text },
    } = shape

    const trimmedText = shape.props.text.trimEnd()

    if (trimmedText.length === 0) {
      this.editor.deleteShapes([shape.id])
    } else {
      if (trimmedText !== shape.props.text) {
        this.editor.updateShapes([
          {
            id,
            type,
            props: {
              text: text.trimEnd(),
            },
          },
        ])
      }
    }
  }

  override onBeforeUpdate = (prev: CustomTextShape, next: CustomTextShape) => {
    if (!next.props.autoSize) return

    const styleDidChange =
      prev.props.fontSize !== next.props.fontSize ||
      prev.props.fontFamily !== next.props.fontFamily ||
      prev.props.fontWeight !== next.props.fontWeight ||
      prev.props.lineHeight !== next.props.lineHeight ||
      prev.props.letterSpacing !== next.props.letterSpacing ||
      prev.props.textAlign !== next.props.textAlign ||
      (prev.props.scale !== 1 && next.props.scale === 1)

    const textDidChange = prev.props.text !== next.props.text

    if (!styleDidChange && !textDidChange) return

    const boundsA = this.getTextSize(prev)
    const boundsB = this.getTextSize(next)

    const wA = boundsA.width * prev.props.scale
    const hA = boundsA.height * prev.props.scale
    const wB = boundsB.width * next.props.scale
    const hB = boundsB.height * next.props.scale

    let delta: Vec | undefined

    // Map textAlign to positioning behavior
    const alignBehavior = next.props.textAlign === 'center' ? 'middle' : next.props.textAlign === 'right' ? 'end' : 'start'

    switch (alignBehavior) {
      case 'middle': {
        delta = new Vec((wB - wA) / 2, textDidChange ? 0 : (hB - hA) / 2)
        break
      }
      case 'end': {
        delta = new Vec(wB - wA, textDidChange ? 0 : (hB - hA) / 2)
        break
      }
      default: {
        if (textDidChange) break
        delta = new Vec(0, (hB - hA) / 2)
        break
      }
    }

    if (delta) {
      delta.rot(next.rotation)
      const { x, y } = next
      return {
        ...next,
        x: x - delta.x,
        y: y - delta.y,
        props: { ...next.props, w: boundsB.width },
      }
    } else {
      return {
        ...next,
        props: { ...next.props, w: boundsB.width },
      }
    }
  }
}
