import React from 'react'
import {
  ShapeUtil,
  HTMLContainer,
  TLOnResizeHandler,
  resizeBox,
  useValue,
  toDomPrecision,
  Rectangle2d,
  Geometry2d,
} from 'tldraw'
import {
  CustomRectangleShape,
  customShapeProps,
  CustomShapeMeta,
  DEFAULT_SHAPE_META,
  ShaderConfig,
  EffectConfig,
} from './customShapeTypes'
import { ShaderCanvas, getShapeClipPath } from '../components/ShaderCanvas'
import { SVGFilterDefs, getFilterReference } from '../filters/SVGFilters'
import { getCSSFilters, getBackdropBlurStyles } from '../hooks/useShapeEffects'

export class CustomRectangleUtil extends ShapeUtil<CustomRectangleShape> {
  static override type = 'custom-rectangle' as const
  static override props = customShapeProps

  getDefaultProps(): CustomRectangleShape['props'] {
    return {
      w: 100,
      h: 100,
    }
  }

  // Helper to get meta value with default
  private getMeta(shape: CustomRectangleShape): CustomShapeMeta {
    return {
      ...DEFAULT_SHAPE_META,
      ...(shape.meta as CustomShapeMeta),
    }
  }

  override component(shape: CustomRectangleShape) {
    const { w, h } = shape.props

    // Reactive values for fill
    const fillColor = useValue('fillColor', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.fillColor as string) || DEFAULT_SHAPE_META.fillColor
    }, [this.editor, shape.id])

    const fillOpacity = useValue('fillOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.fillOpacity as number) ?? DEFAULT_SHAPE_META.fillOpacity
    }, [this.editor, shape.id])

    // Reactive values for stroke
    const strokeColor = useValue('strokeColor', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.strokeColor as string) || DEFAULT_SHAPE_META.strokeColor
    }, [this.editor, shape.id])

    const strokeWeight = useValue('strokeWeight', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.strokeWeight as number) ?? DEFAULT_SHAPE_META.strokeWeight
    }, [this.editor, shape.id])

    const strokeOpacity = useValue('strokeOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.strokeOpacity as number) ?? DEFAULT_SHAPE_META.strokeOpacity
    }, [this.editor, shape.id])

    // Reactive value for corner radius
    const cornerRadius = useValue('cornerRadius', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.cornerRadius as number) ?? DEFAULT_SHAPE_META.cornerRadius
    }, [this.editor, shape.id])

    // Reactive value for gradient
    const gradient = useValue('gradient', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return s?.meta?.gradient as CustomShapeMeta['gradient'] | undefined
    }, [this.editor, shape.id])

    // Reactive value for blend mode
    const blendMode = useValue('blendMode', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.blendMode as string) || DEFAULT_SHAPE_META.blendMode
    }, [this.editor, shape.id])

    // Reactive value for shader
    const shader = useValue('shader', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return s?.meta?.shader as ShaderConfig | undefined
    }, [this.editor, shape.id])

    // Reactive value for effects
    const effects = useValue('effects', () => {
      const s = this.editor.getShape(shape.id) as CustomRectangleShape
      return (s?.meta?.effects as EffectConfig[]) || []
    }, [this.editor, shape.id])

    // Generate unique gradient ID
    const gradientId = `gradient-${shape.id}`

    // Calculate fill - either solid color or gradient
    const fill = gradient ? `url(#${gradientId})` : `#${fillColor}`

    // Calculate stroke style
    const hasStroke = strokeWeight! > 0
    const strokeStyle = hasStroke ? `#${strokeColor}` : 'none'

    // Get CSS filters from effects (drop shadow, layer blur)
    const cssFilters = getCSSFilters(effects)

    // Get clip path for shape
    const clipPath = cornerRadius! > 0
      ? `inset(0 round ${cornerRadius}px)`
      : 'inset(0)'

    // Get backdrop blur styles if background blur effect exists
    const backdropStyles = getBackdropBlurStyles(effects, w, h, clipPath)

    // Get SVG filter reference for inner shadow/noise
    const svgFilterRef = getFilterReference(shape.id, effects)

    return (
      <HTMLContainer
        id={shape.id}
        style={{
          width: w,
          height: h,
          pointerEvents: 'all',
          filter: cssFilters || undefined,
        }}
      >
        {/* Background blur layer */}
        {backdropStyles && (
          <div style={backdropStyles as React.CSSProperties} />
        )}

        <svg
          width={w}
          height={h}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            mixBlendMode: blendMode as React.CSSProperties['mixBlendMode'],
          }}
        >
          {/* Gradient definition */}
          {gradient && (
            <defs>
              <linearGradient
                id={gradientId}
                gradientTransform={`rotate(${gradient.angle}, 0.5, 0.5)`}
              >
                {gradient.stops.map((stop, index) => (
                  <stop
                    key={index}
                    offset={`${stop.position * 100}%`}
                    stopColor={`#${stop.color}`}
                    stopOpacity={stop.opacity ?? 1}
                  />
                ))}
              </linearGradient>
            </defs>
          )}
          {/* SVG filter definitions for inner shadow/noise */}
          <SVGFilterDefs shapeId={shape.id} effects={effects} />
          <rect
            x={hasStroke ? strokeWeight! / 2 : 0}
            y={hasStroke ? strokeWeight! / 2 : 0}
            width={hasStroke ? w - strokeWeight! : w}
            height={hasStroke ? h - strokeWeight! : h}
            rx={cornerRadius}
            ry={cornerRadius}
            fill={fill}
            fillOpacity={fillOpacity}
            stroke={strokeStyle}
            strokeWidth={strokeWeight}
            strokeOpacity={strokeOpacity}
            filter={svgFilterRef || undefined}
          />
        </svg>

        {/* WebGL Shader Canvas */}
        {shader?.enabled && (
          <ShaderCanvas
            shapeId={shape.id}
            shapeType="rectangle"
            width={w}
            height={h}
            shaderConfig={shader}
            cornerRadius={cornerRadius}
            strokeWeight={strokeWeight}
          />
        )}
      </HTMLContainer>
    )
  }

  override indicator(shape: CustomRectangleShape) {
    const { w, h } = shape.props
    const meta = this.getMeta(shape)
    const cornerRadius = meta.cornerRadius ?? 0

    return (
      <rect
        width={toDomPrecision(w)}
        height={toDomPrecision(h)}
        rx={cornerRadius}
        ry={cornerRadius}
        fill="none"
        stroke="var(--color-selected)"
        strokeWidth={1}
      />
    )
  }

  // Required: getGeometry for hit testing and bounds
  override getGeometry(shape: CustomRectangleShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  // Enable resize
  override canResize = () => true
  override canBind = () => true

  override onResize: TLOnResizeHandler<CustomRectangleShape> = (shape, info) => {
    const meta = this.getMeta(shape)
    
    // If aspect ratio is not locked, use default resize
    if (!meta.aspectRatioLocked || !meta.aspectRatio) {
      return resizeBox(shape, info)
    }
    
    // Get the default resize result
    const defaultResize = resizeBox(shape, info)
    
    // Calculate which dimension changed more
    const wChange = Math.abs(defaultResize.props.w - shape.props.w)
    const hChange = Math.abs(defaultResize.props.h - shape.props.h)
    
    // Constrain to aspect ratio based on which dimension changed more
    if (wChange > hChange) {
      // Width changed more - adjust height to match aspect ratio
      const newH = defaultResize.props.w / meta.aspectRatio
      return {
        ...defaultResize,
        props: {
          ...defaultResize.props,
          h: newH
        }
      }
    } else {
      // Height changed more - adjust width to match aspect ratio
      const newW = defaultResize.props.h * meta.aspectRatio
      return {
        ...defaultResize,
        props: {
          ...defaultResize.props,
          w: newW
        }
      }
    }
  }
}

