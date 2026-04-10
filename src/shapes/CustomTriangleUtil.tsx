import React from 'react'
import {
  ShapeUtil,
  HTMLContainer,
  TLOnResizeHandler,
  resizeBox,
  useValue,
  toDomPrecision,
  Polygon2d,
  Geometry2d,
  Vec,
} from 'tldraw'
import {
  CustomTriangleShape,
  customShapeProps,
  CustomShapeMeta,
  DEFAULT_SHAPE_META,
  ShaderConfig,
  EffectConfig,
} from './customShapeTypes'
import { ShaderCanvas } from '../components/ShaderCanvas'
import { SVGFilterDefs, getFilterReference } from '../filters/SVGFilters'
import { getCSSFilters, getBackdropBlurStyles } from '../hooks/useShapeEffects'

export class CustomTriangleUtil extends ShapeUtil<CustomTriangleShape> {
  static override type = 'custom-triangle' as const
  static override props = customShapeProps

  getDefaultProps(): CustomTriangleShape['props'] {
    return {
      w: 100,
      h: 100,
    }
  }

  // Helper to get meta value with default
  private getMeta(shape: CustomTriangleShape): CustomShapeMeta {
    return {
      ...DEFAULT_SHAPE_META,
      ...(shape.meta as CustomShapeMeta),
    }
  }

  // Generate triangle path
  private getTrianglePath(w: number, h: number, strokeWeight: number = 0): string {
    const inset = strokeWeight / 2
    // Triangle points: top center, bottom left, bottom right
    const topX = w / 2
    const topY = inset
    const bottomLeftX = inset
    const bottomLeftY = h - inset
    const bottomRightX = w - inset
    const bottomRightY = h - inset

    return `M ${topX} ${topY} L ${bottomRightX} ${bottomRightY} L ${bottomLeftX} ${bottomLeftY} Z`
  }

  override component(shape: CustomTriangleShape) {
    const { w, h } = shape.props

    // Reactive values for fill
    const fillColor = useValue('fillColor', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return (s?.meta?.fillColor as string) || DEFAULT_SHAPE_META.fillColor
    }, [this.editor, shape.id])

    const fillOpacity = useValue('fillOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return (s?.meta?.fillOpacity as number) ?? DEFAULT_SHAPE_META.fillOpacity
    }, [this.editor, shape.id])

    // Reactive values for stroke
    const strokeColor = useValue('strokeColor', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return (s?.meta?.strokeColor as string) || DEFAULT_SHAPE_META.strokeColor
    }, [this.editor, shape.id])

    const strokeWeight = useValue('strokeWeight', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return (s?.meta?.strokeWeight as number) ?? DEFAULT_SHAPE_META.strokeWeight
    }, [this.editor, shape.id])

    const strokeOpacity = useValue('strokeOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return (s?.meta?.strokeOpacity as number) ?? DEFAULT_SHAPE_META.strokeOpacity
    }, [this.editor, shape.id])

    // Reactive value for gradient
    const gradient = useValue('gradient', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return s?.meta?.gradient as CustomShapeMeta['gradient'] | undefined
    }, [this.editor, shape.id])

    // Reactive value for blend mode
    const blendMode = useValue('blendMode', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return (s?.meta?.blendMode as string) || DEFAULT_SHAPE_META.blendMode
    }, [this.editor, shape.id])

    // Reactive value for shader
    const shader = useValue('shader', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return s?.meta?.shader as ShaderConfig | undefined
    }, [this.editor, shape.id])

    // Reactive value for effects
    const effects = useValue('effects', () => {
      const s = this.editor.getShape(shape.id) as CustomTriangleShape
      return (s?.meta?.effects as EffectConfig[]) || []
    }, [this.editor, shape.id])

    // Generate unique gradient ID
    const gradientId = `gradient-${shape.id}`

    // Calculate fill - either solid color or gradient
    const fill = gradient ? `url(#${gradientId})` : `#${fillColor}`

    // Calculate stroke style
    const hasStroke = strokeWeight! > 0
    const strokeStyle = hasStroke ? `#${strokeColor}` : 'none'

    // Generate triangle path
    const pathD = this.getTrianglePath(w, h, hasStroke ? strokeWeight! : 0)

    // Get CSS filters from effects
    const cssFilters = getCSSFilters(effects)

    // Calculate clip path for triangle
    const inset = (strokeWeight || 0) / 2
    const topX = w / 2
    const topY = inset
    const bottomLeftX = inset
    const bottomLeftY = h - inset
    const bottomRightX = w - inset
    const bottomRightY = h - inset
    const clipPath = `polygon(${(topX / w) * 100}% ${(topY / h) * 100}%, ${(bottomRightX / w) * 100}% ${(bottomRightY / h) * 100}%, ${(bottomLeftX / w) * 100}% ${(bottomLeftY / h) * 100}%)`

    // Get backdrop blur styles
    const backdropStyles = getBackdropBlurStyles(effects, w, h, clipPath)

    // Get SVG filter reference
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
          {/* SVG filter definitions */}
          <SVGFilterDefs shapeId={shape.id} effects={effects} />
          <path
            d={pathD}
            fill={fill}
            fillOpacity={fillOpacity}
            stroke={strokeStyle}
            strokeWidth={strokeWeight}
            strokeOpacity={strokeOpacity}
            strokeLinejoin="round"
            filter={svgFilterRef || undefined}
          />
        </svg>

        {/* WebGL Shader Canvas */}
        {shader?.enabled && (
          <ShaderCanvas
            shapeId={shape.id}
            shapeType="triangle"
            width={w}
            height={h}
            shaderConfig={shader}
            strokeWeight={strokeWeight}
          />
        )}
      </HTMLContainer>
    )
  }

  override indicator(shape: CustomTriangleShape) {
    const { w, h } = shape.props
    const pathD = this.getTrianglePath(w, h, 0)

    return (
      <path
        d={pathD}
        fill="none"
        stroke="var(--color-selected)"
        strokeWidth={1}
      />
    )
  }

  // Required: getGeometry for hit testing and bounds
  override getGeometry(shape: CustomTriangleShape): Geometry2d {
    const { w, h } = shape.props
    // Triangle points: top center, bottom right, bottom left
    const points = [
      new Vec(w / 2, 0),      // Top center
      new Vec(w, h),          // Bottom right
      new Vec(0, h),          // Bottom left
    ]
    return new Polygon2d({
      points,
      isFilled: true,
    })
  }

  // Enable resize
  override canResize = () => true
  override canBind = () => true

  override onResize: TLOnResizeHandler<CustomTriangleShape> = (shape, info) => {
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

