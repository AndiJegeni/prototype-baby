import { useEditor } from 'tldraw';

export function CustomFrameTool() {
  const editor = useEditor();

  const handleClick = () => {
    // Get the center of the viewport
    const viewportCenter = editor.getViewportPageCenter();

    // Create a custom frame at the center
    editor.createShape({
      type: 'custom-frame',
      x: viewportCenter.x - 200, // Center the 400px wide frame
      y: viewportCenter.y - 150, // Center the 300px tall frame
      props: {
        w: 400,
        h: 300,
        name: 'Frame',
        color: '#3b82f6',
        headerColor: '#2563eb',
        opacity: 1.0,
      },
    });
  };

  return (
    <button
      className="tlui-button tlui-button__menu"
      onClick={handleClick}
      title="Create Custom Frame"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 12px',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="2"
          stroke="currentColor"
          strokeWidth="2"
        />
        <line x1="3" y1="8" x2="21" y2="8" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span>Custom Frame</span>
    </button>
  );
}
