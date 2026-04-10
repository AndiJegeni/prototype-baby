import { FRAME_COLORS } from './constants';

interface ColorPaletteProps {
  onColorSelect: (colorName: string) => void;
  onReset: () => void;
  selectedColor?: string | null;
}

export function ColorPalette({ onColorSelect, onReset, selectedColor }: ColorPaletteProps) {
  return (
    <div className="color-palette">
      <div className="color-palette-label">Frame Color</div>
      <div className="color-palette-swatches">
        {/* Reset button */}
        <button
          className={`color-swatch reset-swatch ${selectedColor === null ? 'selected' : ''}`}
          onClick={onReset}
          title="Reset to default"
          aria-label="Reset frame color to default"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 8L14 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>

        {/* Color swatches */}
        {Object.entries(FRAME_COLORS).map(([colorName, colors]) => (
          <button
            key={colorName}
            className={`color-swatch ${selectedColor === colorName ? 'selected' : ''}`}
            style={{
              backgroundColor: colors.border,
            }}
            onClick={() => onColorSelect(colorName)}
            title={colorName}
            aria-label={`Set frame color to ${colorName}`}
          />
        ))}
      </div>
    </div>
  );
}
