import { BaseBoxShapeTool } from 'tldraw'
import { DEFAULT_SHAPE_META } from '../shapes/customShapeTypes'

/**
 * Custom Polygon Tool - creates custom-polygon shapes (hexagon by default) with full styling support
 */
export class CustomPolygonTool extends BaseBoxShapeTool {
  static override id = 'custom-polygon'
  static override initial = 'idle'

  // This is the shape type that will be created when using this tool
  override shapeType = 'custom-polygon' as const

  // Set default white fill when creating new polygons
  override onCreate(shape: any) {
    this.editor.updateShape({
      ...shape,
      props: {
        ...shape.props,
        sides: 6, // Default to hexagon
      },
      meta: {
        ...shape.meta,
        fillColor: DEFAULT_SHAPE_META.fillColor,
        fillOpacity: DEFAULT_SHAPE_META.fillOpacity,
        strokeColor: DEFAULT_SHAPE_META.strokeColor,
        strokeWeight: DEFAULT_SHAPE_META.strokeWeight,
        strokeOpacity: DEFAULT_SHAPE_META.strokeOpacity,
        blendMode: DEFAULT_SHAPE_META.blendMode,
      }
    })
  }
}


