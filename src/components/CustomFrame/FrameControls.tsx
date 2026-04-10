import { useState, useEffect } from 'react';
import { useEditor, useValue, TLFrameShape } from 'tldraw';
import { ColorPalette } from './ColorPalette';
import { FRAME_COLORS } from './constants';
import { CustomFrameShape } from './CustomFrameUtil';

export function FrameControls() {
  const editor = useEditor();
  const [name, setName] = useState('Frame');
  const [selectedColorName, setSelectedColorName] = useState<string | null>(null);

  // Track selected shapes to update controls
  const selectedShapes = useValue(
    'selectedShapes',
    () => editor.getSelectedShapes(),
    [editor]
  );

  // Filter for custom frames (type 'custom-frame')
  const selectedFrames = selectedShapes.filter(
    (s) => s.type === 'custom-frame'
  ) as CustomFrameShape[];

  // Update controls when selection changes
  useEffect(() => {
    if (selectedFrames.length === 1) {
      const frame = selectedFrames[0];
      setName(frame.props.name || 'Frame');

      // Find matching color name based on customColor
      if (frame.props.customColor) {
        const colorEntry = Object.entries(FRAME_COLORS).find(
          ([, colors]) => colors.border === frame.props.customColor
        );
        if (colorEntry) {
          setSelectedColorName(colorEntry[0]);
        } else {
          setSelectedColorName(null);
        }
      } else {
        setSelectedColorName(null); // No custom color set
      }
    } else if (selectedFrames.length > 1) {
      // Multiple frames selected
      setName('Multiple frames');

      // Check if all frames have the same color
      const firstColor = selectedFrames[0].props.customColor;
      const allSameColor = selectedFrames.every(f => f.props.customColor === firstColor);

      if (allSameColor && firstColor) {
        const colorEntry = Object.entries(FRAME_COLORS).find(
          ([, colors]) => colors.border === firstColor
        );
        if (colorEntry) {
          setSelectedColorName(colorEntry[0]);
        } else {
          setSelectedColorName(null);
        }
      } else {
        setSelectedColorName(null);
      }
    }
  }, [selectedFrames]);

  const handleColorChange = (colorName: string) => {
    const colors = FRAME_COLORS[colorName];
    setSelectedColorName(colorName);

    selectedFrames.forEach((frame) => {
      editor.updateShape({
        id: frame.id,
        type: 'custom-frame',
        props: {
          customColor: colors.border,
          customHeaderColor: colors.header,
        },
      });
    });
  };

  const handleResetColor = () => {
    setSelectedColorName(null);

    selectedFrames.forEach((frame) => {
      editor.updateShape({
        id: frame.id,
        type: 'custom-frame',
        props: {
          customColor: undefined,
          customHeaderColor: undefined,
        },
      });
    });
  };

  const handleNameChange = (newName: string) => {
    setName(newName);

    // Only update if single frame selected
    if (selectedFrames.length === 1) {
      editor.updateShape({
        id: selectedFrames[0].id,
        type: 'custom-frame',
        props: { name: newName },
      });
    }
  };

  // Don't show controls if no frames are selected
  if (selectedFrames.length === 0) {
    return null;
  }

  return (
    <div className="frame-controls">
      <div className="frame-controls-header">Frame Controls</div>

      <ColorPalette
        onColorSelect={handleColorChange}
        onReset={handleResetColor}
        selectedColor={selectedColorName}
      />

      <div className="frame-control-group">
        <label className="frame-control-label">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          disabled={selectedFrames.length > 1}
          className="frame-name-input"
          placeholder="Frame name"
        />
      </div>
    </div>
  );
}
