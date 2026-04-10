import { BaseBoxShapeTool } from 'tldraw'

/**
 * Custom Frame Tool - creates custom-frame shapes instead of default frames
 */
export class CustomFrameTool extends BaseBoxShapeTool {
  static id = 'custom-frame'
  static initial = 'idle'
  
  // This is the shape type that will be created when using this tool
  shapeType = 'custom-frame'
}
