import { StateNode, TLStateNodeConstructor, TLEventHandlers, createShapeId } from 'tldraw'
import { DEFAULT_TEXT_TYPOGRAPHY } from '../shapes/customShapeTypes'

/**
 * Idle state for CustomTextTool
 */
class Idle extends StateNode {
  static override id = 'idle'

  override onPointerDown: TLEventHandlers['onPointerDown'] = (info) => {
    this.parent.transition('pointing', info)
  }

  override onEnter = () => {
    this.editor.setCursor({ type: 'cross', rotation: 0 })
  }

  override onCancel = () => {
    this.editor.setCurrentTool('select')
  }
}

/**
 * Pointing state for CustomTextTool - creates the text shape on click
 */
class Pointing extends StateNode {
  static override id = 'pointing'

  override onPointerUp: TLEventHandlers['onPointerUp'] = () => {
    this.complete()
  }

  override onComplete: TLEventHandlers['onComplete'] = () => {
    this.complete()
  }

  override onCancel: TLEventHandlers['onCancel'] = () => {
    this.cancel()
  }

  override onInterrupt: TLEventHandlers['onInterrupt'] = () => {
    this.cancel()
  }

  private complete() {
    const { currentPagePoint } = this.editor.inputs

    const id = createShapeId()

    this.editor.createShape({
      id,
      type: 'custom-text',
      x: currentPagePoint.x,
      y: currentPagePoint.y,
      props: {
        text: '',
        w: 100,
        fontFamily: DEFAULT_TEXT_TYPOGRAPHY.fontFamily,
        fontSize: DEFAULT_TEXT_TYPOGRAPHY.fontSize,
        fontWeight: DEFAULT_TEXT_TYPOGRAPHY.fontWeight,
        lineHeight: DEFAULT_TEXT_TYPOGRAPHY.lineHeight,
        letterSpacing: DEFAULT_TEXT_TYPOGRAPHY.letterSpacing,
        textAlign: DEFAULT_TEXT_TYPOGRAPHY.textAlign,
        verticalAlign: DEFAULT_TEXT_TYPOGRAPHY.verticalAlign,
        autoSize: true,
        scale: 1,
      },
      meta: {
        fillColor: 'FFFFFF', // Default white text
        fillOpacity: 100,
      },
    })

    this.editor.setEditingShape(id)
    this.editor.setCurrentTool('select')
    this.editor.root.getCurrent()?.transition('editing_shape', {})
  }

  private cancel() {
    this.parent.transition('idle', {})
  }
}

/**
 * Custom Text Tool - creates custom-text shapes with full color support
 */
export class CustomTextTool extends StateNode {
  static override id = 'custom-text'
  static override initial = 'idle'
  static override children = (): TLStateNodeConstructor[] => [Idle, Pointing]
  static override isLockable = false
  override shapeType = 'custom-text' as const
}
