import React from 'react';
import {
  FrameShapeUtil,
  HTMLContainer,
  TLFrameShape,
  TLShape,
  frameShapeMigrations,
  frameShapeProps,
  toDomPrecision,
  useValue
} from 'tldraw';

// Use default TLFrameShape with tldraw's color system
export type CustomFrameShape = TLFrameShape;

export class CustomFrameUtil extends FrameShapeUtil {
  // Use unique type name to avoid conflict with built-in 'frame'
  static override type = 'custom-frame' as const;

  // Use default frame props (includes color from tldraw's style system)
  static override props = frameShapeProps;
  static override migrations = frameShapeMigrations;

  // Figma-style rendering: solid fill, no header
  override component(shape: CustomFrameShape) {
    const { w, h } = shape.props;

    // Make color reactive - re-render when meta.fillColor changes
    const fillColorHex = useValue('fillColor', () => {
      const s = this.editor.getShape(shape.id) as CustomFrameShape;
      return s?.meta?.fillColor as string | undefined;
    }, [this.editor, shape.id]);

    const fillOpacity = useValue('fillOpacity', () => {
      const s = this.editor.getShape(shape.id) as CustomFrameShape;
      return (s?.meta?.fillOpacity as number | undefined) ?? 1;
    }, [this.editor, shape.id]);

    // Use hex color from meta if available, otherwise default to white
    const backgroundColor = fillColorHex ? `#${fillColorHex}` : '#FFFFFF';

    // Get frame name reactively
    const frameName = useValue('frameName', () => {
      const s = this.editor.getShape(shape.id) as CustomFrameShape;
      return s?.props.name || 'Frame';
    }, [this.editor, shape.id]);

    return (
      <>
        {/* Frame name label - rendered outside HTMLContainer to avoid clipping */}
        <div
          style={{
            position: 'absolute',
            top: '-22px',
            left: '0px',
            fontSize: '12px',
            fontWeight: '500',
            color: 'var(--color-text-1)',
            fontFamily: 'var(--tl-font-ui)',
            whiteSpace: 'nowrap',
            userSelect: 'none',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          {frameName}
        </div>
        <HTMLContainer
          id={shape.id}
          style={{
            width: w,
            height: h,
            pointerEvents: 'all',
            backgroundColor,
            opacity: fillOpacity,
            borderRadius: '2px',
            position: 'relative',
          }}
        />
      </>
    );
  }

  override indicator(shape: CustomFrameShape) {
    const { w, h } = shape.props;

    return (
      <rect
        width={toDomPrecision(w)}
        height={toDomPrecision(h)}
        fill="none"
        stroke="var(--color-selected)"
        strokeWidth={1}
      />
    );
  }

  // CRITICAL: Container methods for drag-and-drop functionality
  override onDragShapesIn = (shape: CustomFrameShape, shapes: TLShape[]) => {
    const shapesToReparent = shapes.filter((s) => s.parentId !== shape.id);
    if (shapesToReparent.length === 0) return;

    this.editor.reparentShapes(
      shapesToReparent.map((s) => s.id),
      shape.id
    );
  };

  override onDragShapesOut = (shape: CustomFrameShape, shapes: TLShape[]) => {
    const shapesToReparent = shapes.filter((s) => s.parentId === shape.id);
    if (shapesToReparent.length === 0) return;

    this.editor.reparentShapes(
      shapesToReparent.map((s) => s.id),
      this.editor.getCurrentPageId()
    );
  };

  // Double-click edge to fit frame to children
  override onDoubleClickEdge = (shape: CustomFrameShape) => {
    const children = this.editor.getSortedChildIdsForParent(shape.id);
    if (children.length === 0) return;

    const childrenBounds = this.editor.getSelectionRotatedPageBounds(children);
    if (!childrenBounds) return;

    const padding = 20;
    const shapePageBounds = this.editor.getShapePageBounds(shape);
    if (!shapePageBounds) return;

    // Calculate new dimensions
    const newWidth = childrenBounds.width + padding * 2;
    const newHeight = childrenBounds.height + padding * 2 + 40; // Extra for header

    this.editor.updateShape({
      id: shape.id,
      type: 'custom-frame',
      props: {
        w: newWidth,
        h: newHeight,
      },
    });
  };

  // Double-click header to select all children
  override onDoubleClick = (shape: CustomFrameShape) => {
    const children = this.editor.getSortedChildIdsForParent(shape.id);
    if (children.length > 0) {
      this.editor.setSelectedShapes(children);
    }
  };
}
