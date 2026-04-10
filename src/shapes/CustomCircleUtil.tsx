import React from 'react'
import {
  ShapeUtil,
  HTMLContainer,
  TLOnResizeHandler,
  resizeBox,
  useValue,
  toDomPrecision,
  Ellipse2d,
  Geometry2d,
} from 'tldraw'
import {
  CustomCircleShape,
  customShapeProps,
  CustomShapeMeta,
  DEFAULT_SHAPE_META,
  ShaderConfig,
  EffectConfig,
} from './customShapeTypes'
import { ShaderCanvas } from '../components/ShaderCanvas'
import { SVGFilterDefs, getFilterReference } from '../filters/SVGFilters'
import { getCSSFilters, getBackdropBlurStyles } from '../hooks/useShapeEffects'

export class CustomCircleUtil extends ShapeUtil<CustomCircleShape> {
  static override type = 'custom-circle' as const
  static override props = customShapeProps

  getDefaultProps(): CustomCircleShape['props'] {
    return {
      w: 64,
      h: 64,
    }
  }

  // Helper to get meta value with default
  private getMeta(shape: CustomCircleShape): CustomShapeMeta {
    return {
      ...DEFAULT_SHAPE_META,
      ...(shape.meta as CustomShapeMeta),
    }
  }

  override component(shape: CustomCircleShape) {
    const { w, h } = shape.props

    // Reactive values for fill
    const fillColor = useValue('fillColor', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return (s?.meta?.fillColor as string) || DEFAULT_SHAPE_META.fillColor
    }, [this.editor, shape.id])

    const fillOpacity = useValue('fillOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return (s?.meta?.fillOpacity as number) ?? DEFAULT_SHAPE_META.fillOpacity
    }, [this.editor, shape.id])

    // Reactive values for stroke
    const strokeColor = useValue('strokeColor', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return (s?.meta?.strokeColor as string) || DEFAULT_SHAPE_META.strokeColor
    }, [this.editor, shape.id])

    const strokeWeight = useValue('strokeWeight', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return (s?.meta?.strokeWeight as number) ?? DEFAULT_SHAPE_META.strokeWeight
    }, [this.editor, shape.id])

    const strokeOpacity = useValue('strokeOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return (s?.meta?.strokeOpacity as number) ?? DEFAULT_SHAPE_META.strokeOpacity
    }, [this.editor, shape.id])

    // Reactive value for gradient
    const gradient = useValue('gradient', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return s?.meta?.gradient as CustomShapeMeta['gradient'] | undefined
    }, [this.editor, shape.id])

    // Reactive value for blend mode
    const blendMode = useValue('blendMode', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return (s?.meta?.blendMode as string) || DEFAULT_SHAPE_META.blendMode
    }, [this.editor, shape.id])

    // Reactive value for shader
    const shader = useValue('shader', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return s?.meta?.shader as ShaderConfig | undefined
    }, [this.editor, shape.id])

    // Reactive value for effects
    const effects = useValue('effects', () => {
      const s = this.editor.getShape(shape.id) as CustomCircleShape
      return (s?.meta?.effects as EffectConfig[]) || []
    }, [this.editor, shape.id])

    // Generate unique gradient ID
    const gradientId = `gradient-${shape.id}`

    // Calculate fill - either solid color or gradient
    const fill = gradient ? `url(#${gradientId})` : `#${fillColor}`

    // Calculate stroke style
    const hasStroke = strokeWeight! > 0
    const strokeStyle = hasStroke ? `#${strokeColor}` : 'none'

    // Calculate ellipse center and radii
    const cx = w / 2
    const cy = h / 2
    const rx = hasStroke ? (w - strokeWeight!) / 2 : w / 2
    const ry = hasStroke ? (h - strokeWeight!) / 2 : h / 2

    // Get CSS filters from effects
    const cssFilters = getCSSFilters(effects)

    // Clip path for ellipse
    const clipPath = `ellipse(50% 50% at 50% 50%)`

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
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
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
            shapeType="circle"
            width={w}
            height={h}
            shaderConfig={shader}
            strokeWeight={strokeWeight}
          />
        )}
      </HTMLContainer>
    )
  }

  override indicator(shape: CustomCircleShape) {
    const { w, h } = shape.props
    const cx = w / 2
    const cy = h / 2
    const rx = w / 2
    const ry = h / 2

    return (
      <ellipse
        cx={toDomPrecision(cx)}
        cy={toDomPrecision(cy)}
        rx={toDomPrecision(rx)}
        ry={toDomPrecision(ry)}
        fill="none"
        stroke="var(--color-selected)"
        strokeWidth={1}
      />
    )
  }

  // Required: getGeometry for hit testing and bounds
  override getGeometry(shape: CustomCircleShape): Geometry2d {
    return new Ellipse2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  // Enable resize
  override canResize = () => true
  override canBind = () => true

  override onResize: TLOnResizeHandler<CustomCircleShape> = (shape, info) => {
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

