import { BaseBoxShapeTool } from 'tldraw'
import { DEFAULT_SHAPE_META } from '../shapes/customShapeTypes'

/**
 * Custom Triangle Tool - creates custom-triangle shapes with full styling support
 */
export class CustomTriangleTool extends BaseBoxShapeTool {
  static override id = 'custom-triangle'
  static override initial = 'idle'

  // This is the shape type that will be created when using this tool
  override shapeType = 'custom-triangle' as const

  // Set default white fill when creating new triangles
  override onCreate(shape: any) {
    this.editor.updateShape({
      ...shape,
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


