import { BaseBoxShapeTool, TLShapeId } from 'tldraw'

/**
 * Custom Frame Tool - creates custom-frame shapes with color customization
 */
export class CustomFrameTool extends BaseBoxShapeTool {
  static override id = 'custom-frame'
  static override initial = 'idle'

  // This is the shape type that will be created when using this tool
  override shapeType = 'custom-frame'

  // Find the next available frame number with smart gap-filling
  private getNextFrameNumber(): number {
    const allShapes = this.editor.getCurrentPageShapes()
    const customFrames = allShapes.filter(s => s.type === 'custom-frame')

    // Extract numbers from existing frame names (e.g., "Frame 1" → 1)
    const existingNumbers: number[] = []
    customFrames.forEach(frame => {
      const match = frame.props.name?.match(/Frame (\d+)/)
      if (match) {
        existingNumbers.push(parseInt(match[1], 10))
      }
    })

    // If no frames exist, start with 1
    if (existingNumbers.length === 0) {
      return 1
    }

    // Sort numbers
    existingNumbers.sort((a, b) => a - b)

    // Find the smallest missing number (gap-filling)
    for (let i = 1; i <= existingNumbers.length; i++) {
      if (!existingNumbers.includes(i)) {
        return i // Fill the gap
      }
    }

    // No gaps found, return max + 1
    return Math.max(...existingNumbers) + 1
  }

  // Set default white fill and auto-numbered name when creating new frames
  override onCreate(shape: any) {
    const frameNumber = this.getNextFrameNumber()

    // Set default white fill color and frame name in one update
    this.editor.updateShape({
      ...shape,
      props: {
        ...shape.props,
        name: `Frame ${frameNumber}`
      },
      meta: {
        ...shape.meta,
        fillColor: 'FFFFFF',
        fillOpacity: 1
      }
    })
  }
}
