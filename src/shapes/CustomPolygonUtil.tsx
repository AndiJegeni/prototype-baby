import React from 'react'
import {
  ShapeUtil,
  HTMLContainer,
  TLOnResizeHandler,
  resizeBox,
  useValue,
  toDomPrecision,
  T,
  Polygon2d,
  Geometry2d,
  Vec,
} from 'tldraw'
import {
  CustomPolygonShape,
  customPolygonProps,
  CustomShapeMeta,
  DEFAULT_SHAPE_META,
  ShaderConfig,
  EffectConfig,
} from './customShapeTypes'
import { ShaderCanvas } from '../components/ShaderCanvas'
import { SVGFilterDefs, getFilterReference } from '../filters/SVGFilters'
import { getCSSFilters, getBackdropBlurStyles } from '../hooks/useShapeEffects'

export class CustomPolygonUtil extends ShapeUtil<CustomPolygonShape> {
  static override type = 'custom-polygon' as const
  static override props = customPolygonProps

  getDefaultProps(): CustomPolygonShape['props'] {
    return {
      w: 100,
      h: 100,
      sides: 6, // Default to hexagon
    }
  }

  // Helper to get meta value with default
  private getMeta(shape: CustomPolygonShape): CustomShapeMeta {
    return {
      ...DEFAULT_SHAPE_META,
      ...(shape.meta as CustomShapeMeta),
    }
  }

  // Generate polygon path for regular polygon with n sides
  private getPolygonPath(w: number, h: number, sides: number, strokeWeight: number = 0): string {
    const inset = strokeWeight / 2
    const cx = w / 2
    const cy = h / 2
    const rx = (w / 2) - inset
    const ry = (h / 2) - inset

    // Generate points for a regular polygon
    // Start from top (-90 degrees) and go clockwise
    const points: string[] = []
    for (let i = 0; i < sides; i++) {
      const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
      const x = cx + rx * Math.cos(angle)
      const y = cy + ry * Math.sin(angle)
      points.push(`${x},${y}`)
    }

    return `M ${points.join(' L ')} Z`
  }

  override component(shape: CustomPolygonShape) {
    const { w, h, sides = 6 } = shape.props

    // Reactive values for fill
    const fillColor = useValue('fillColor', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return (s?.meta?.fillColor as string) || DEFAULT_SHAPE_META.fillColor
    }, [this.editor, shape.id])

    const fillOpacity = useValue('fillOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return (s?.meta?.fillOpacity as number) ?? DEFAULT_SHAPE_META.fillOpacity
    }, [this.editor, shape.id])

    // Reactive values for stroke
    const strokeColor = useValue('strokeColor', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return (s?.meta?.strokeColor as string) || DEFAULT_SHAPE_META.strokeColor
    }, [this.editor, shape.id])

    const strokeWeight = useValue('strokeWeight', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return (s?.meta?.strokeWeight as number) ?? DEFAULT_SHAPE_META.strokeWeight
    }, [this.editor, shape.id])

    const strokeOpacity = useValue('strokeOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return (s?.meta?.strokeOpacity as number) ?? DEFAULT_SHAPE_META.strokeOpacity
    }, [this.editor, shape.id])

    // Reactive value for gradient
    const gradient = useValue('gradient', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return s?.meta?.gradient as CustomShapeMeta['gradient'] | undefined
    }, [this.editor, shape.id])

    // Reactive value for blend mode
    const blendMode = useValue('blendMode', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return (s?.meta?.blendMode as string) || DEFAULT_SHAPE_META.blendMode
    }, [this.editor, shape.id])

    // Reactive value for shader
    const shader = useValue('shader', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return s?.meta?.shader as ShaderConfig | undefined
    }, [this.editor, shape.id])

    // Reactive value for effects
    const effects = useValue('effects', () => {
      const s = this.editor.getShape(shape.id) as CustomPolygonShape
      return (s?.meta?.effects as EffectConfig[]) || []
    }, [this.editor, shape.id])

    // Generate unique gradient ID
    const gradientId = `gradient-${shape.id}`

    // Calculate fill - either solid color or gradient
    const fill = gradient ? `url(#${gradientId})` : `#${fillColor}`

    // Calculate stroke style
    const hasStroke = strokeWeight! > 0
    const strokeStyle = hasStroke ? `#${strokeColor}` : 'none'

    // Generate polygon path
    const pathD = this.getPolygonPath(w, h, sides, hasStroke ? strokeWeight! : 0)

    // Get CSS filters from effects
    const cssFilters = getCSSFilters(effects)

    // Calculate clip path for polygon
    const inset = (strokeWeight || 0) / 2
    const cx = w / 2
    const cy = h / 2
    const rx = (w / 2) - inset
    const ry = (h / 2) - inset
    const polygonPoints: string[] = []
    for (let i = 0; i < sides; i++) {
      const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
      const px = cx + rx * Math.cos(angle)
      const py = cy + ry * Math.sin(angle)
      polygonPoints.push(`${(px / w) * 100}% ${(py / h) * 100}%`)
    }
    const clipPath = `polygon(${polygonPoints.join(', ')})`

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
            shapeType="polygon"
            width={w}
            height={h}
            shaderConfig={shader}
            sides={sides}
            strokeWeight={strokeWeight}
          />
        )}
      </HTMLContainer>
    )
  }

  override indicator(shape: CustomPolygonShape) {
    const { w, h, sides = 6 } = shape.props
    const pathD = this.getPolygonPath(w, h, sides, 0)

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
  override getGeometry(shape: CustomPolygonShape): Geometry2d {
    const { w, h, sides = 6 } = shape.props
    const cx = w / 2
    const cy = h / 2
    const rx = w / 2
    const ry = h / 2

    // Generate points for a regular polygon
    const points: Vec[] = []
    for (let i = 0; i < sides; i++) {
      const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
      const x = cx + rx * Math.cos(angle)
      const y = cy + ry * Math.sin(angle)
      points.push(new Vec(x, y))
    }

    return new Polygon2d({
      points,
      isFilled: true,
    })
  }

  // Enable resize
  override canResize = () => true
  override canBind = () => true

  override onResize: TLOnResizeHandler<CustomPolygonShape> = (shape, info) => {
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

