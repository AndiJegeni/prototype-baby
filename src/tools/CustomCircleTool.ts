import { BaseBoxShapeTool } from 'tldraw'
import { DEFAULT_SHAPE_META } from '../shapes/customShapeTypes'

/**
 * Custom Circle Tool - creates custom-circle shapes with full styling support
 */
export class CustomCircleTool extends BaseBoxShapeTool {
  static override id = 'custom-circle'
  static override initial = 'idle'

  // This is the shape type that will be created when using this tool
  override shapeType = 'custom-circle' as const

  // Set default white fill when creating new circles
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


