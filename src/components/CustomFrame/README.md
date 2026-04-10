# Custom Frame System

A custom frame shape system for tldraw that provides full color customization, visual styling, and frame management capabilities.

## Features

- **Custom Colors**: Choose from 7 predefined color schemes (blue, red, green, orange, purple, pink, gray)
- **Opacity Control**: Adjust frame transparency from 0 to 1
- **Editable Names**: Give each frame a custom name displayed in the header
- **Interactive**: Resize, rotate, move, and delete frames like any tldraw shape
- **Expand Gesture**: Double-click an edge to expand the frame by 50%
- **Batch Operations**: Select multiple frames to update their properties simultaneously

## Usage

### Creating Custom Frames

#### Programmatically

```typescript
editor.createShape({
  type: 'custom-frame',
  x: 100,
  y: 100,
  props: {
    w: 500,
    h: 400,
    name: 'My Frame',
    color: '#3b82f6',
    headerColor: '#2563eb',
    opacity: 1.0
  }
})
```

#### Bulk Creation

```typescript
editor.createShapes([
  { type: 'custom-frame', x: 50, y: 50, props: { name: 'Frame 1' } },
  { type: 'custom-frame', x: 500, y: 50, props: { name: 'Frame 2', color: '#ef4444', headerColor: '#dc2626' } },
  { type: 'custom-frame', x: 50, y: 400, props: { name: 'Frame 3', color: '#10b981', headerColor: '#059669' } },
])
```

### Using the Frame Controls

When you select one or more custom frames, the Frame Controls panel appears in the top-right corner with:

1. **Color Palette**: Click any color swatch to change the frame's border and header colors
2. **Opacity Slider**: Adjust transparency from 0.0 to 1.0
3. **Name Input**: Edit the frame's name (disabled when multiple frames are selected)

### Predefined Colors

```typescript
const FRAME_COLORS = {
  blue: { border: '#3b82f6', header: '#2563eb' },
  red: { border: '#ef4444', header: '#dc2626' },
  green: { border: '#10b981', header: '#059669' },
  orange: { border: '#f59e0b', header: '#d97706' },
  purple: { border: '#8b5cf6', header: '#7c3aed' },
  pink: { border: '#ec4899', header: '#db2777' },
  gray: { border: '#6b7280', header: '#4b5563' },
}
```

### Updating Frame Properties

#### Change Color

```typescript
const selectedFrames = editor.getSelectedShapes()
  .filter(s => s.type === 'custom-frame')

selectedFrames.forEach(frame => {
  editor.updateShape({
    id: frame.id,
    type: 'custom-frame',
    props: {
      color: '#ef4444',
      headerColor: '#dc2626'
    }
  })
})
```

#### Change Opacity

```typescript
editor.updateShape({
  id: frameId,
  type: 'custom-frame',
  props: { opacity: 0.5 }
})
```

#### Change Name

```typescript
editor.updateShape({
  id: frameId,
  type: 'custom-frame',
  props: { name: 'Updated Frame Name' }
})
```

## File Structure

```
src/components/CustomFrame/
├── CustomFrameUtil.tsx          # Main shape utility class
├── CustomFrameTypes.ts          # Type definitions
├── FrameControls.tsx            # Control panel component
├── FrameControls.css            # Control panel styles
├── ColorPalette.tsx             # Color picker component
├── CustomFrameTool.jsx          # Tool for creating frames
├── constants.ts                 # Colors, defaults, etc.
├── index.ts                     # Exports
└── README.md                    # This file
```

## Integration

The custom frame system is integrated into the main app through:

1. **Shape Utilities**: `CustomFrameUtil` added to `shapeUtilsArray`
2. **Components**: `FrameControls` rendered in the canvas overlays
3. **Styles**: `FrameControls.css` imported in App.jsx

## Default Properties

```typescript
{
  w: 400,           // Width
  h: 300,           // Height
  name: 'Frame',    // Display name
  color: '#3b82f6', // Border color (blue)
  headerColor: '#2563eb', // Header background (darker blue)
  opacity: 1.0      // Full opacity
}
```

## Keyboard Shortcuts & Gestures

- **Double-click edge**: Expand frame by 50% (1.5x current size)
- **Escape**: Deselect frame
- **Delete/Backspace**: Delete selected frame
- **Cmd/Ctrl + D**: Duplicate frame

## Examples

### Create a Semi-Transparent Frame

```typescript
editor.createShape({
  type: 'custom-frame',
  x: 200,
  y: 200,
  props: {
    name: 'Overlay Frame',
    opacity: 0.6
  }
})
```

### Create a Large Red Frame

```typescript
editor.createShape({
  type: 'custom-frame',
  x: 100,
  y: 100,
  props: {
    w: 800,
    h: 600,
    name: 'Large Container',
    color: '#ef4444',
    headerColor: '#dc2626'
  }
})
```

## Notes

- Custom frames are separate from tldraw's default frames
- All shape state is automatically persisted in tldraw's store
- Frames can contain other shapes (they act as containers)
- The frame header is always visible and displays the frame name
- Batch operations work on multiple selected frames simultaneously
