import { useState, useEffect } from 'react'
import { useEditor, useValue } from 'tldraw'
import './TopBar.css'

import HomeIcon from '../icons/home.svg'
import FlipBackwardIcon from '../icons/flip-backward.svg'
import FlipForwardIcon from '../icons/flip-forward.svg'

export function TopBar({ onToggleSidebar, isSidebarOpen, stateRef }) {
  const editor = useEditor()
  const [codeEditorOpen, setCodeEditorOpen] = useState(() => !!stateRef?.current?.codeEditorShape)

  useEffect(() => {
    const syncCodeEditorOpen = () => {
      setTimeout(() => setCodeEditorOpen(!!stateRef?.current?.codeEditorShape), 0)
    }
    window.addEventListener('open-code-editor', syncCodeEditorOpen)
    return () => window.removeEventListener('open-code-editor', syncCodeEditorOpen)
  }, [stateRef])

  const handleUndo = () => editor?.undo()
  const handleRedo = () => editor?.redo()
  const handleZoomIn = () => editor?.zoomIn()
  const handleZoomOut = () => editor?.zoomOut()
  const handleZoomToFit = () => editor?.zoomToFit()
  const handleHome = () => window.dispatchEvent(new CustomEvent('home-clicked'))

  const zoomLevel = useValue(
    'zoom',
    () => (editor ? Math.round(editor.getCamera().z * 100) : 100),
    [editor]
  )

  return (
    <div className="top-bar">
      <div className="top-bar-left">
        <button className="top-bar-btn" onClick={handleHome} title="Home">
          <img src={HomeIcon} alt="Home" width="14" height="14" />
        </button>

        <button
          className={`top-bar-btn ${isSidebarOpen ? 'top-bar-btn-active' : ''}`}
          onClick={onToggleSidebar}
          title={isSidebarOpen ? 'Close Agent (Cmd+L)' : 'Open Agent (Cmd+L)'}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12C21 16.9706 16.9706 21 12 21C10.8 21 9.66 20.766 8.615 20.342C8.415 20.261 8.315 20.22 8.234 20.202C8.155 20.184 8.097 20.178 8.016 20.178C7.933 20.178 7.843 20.193 7.662 20.223L4.104 20.816C3.732 20.878 3.545 20.909 3.411 20.851C3.293 20.8 3.199 20.707 3.148 20.589C3.09 20.454 3.122 20.268 3.184 19.895L3.777 16.337C3.807 16.157 3.822 16.067 3.822 15.984C3.822 15.903 3.815 15.844 3.798 15.765C3.779 15.684 3.739 15.584 3.658 15.384C3.233 14.34 3 13.197 3 12C3 7.029 7.029 3 12 3C16.971 3 21 7.029 21 12Z"/>
          </svg>
        </button>

        {codeEditorOpen && (
          <button
            className="top-bar-btn"
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-code-editor-sidebar'))}
            title="Toggle file explorer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7.8 3h8.4c1.68 0 2.52 0 3.16.327.57.288 1.03.746 1.32 1.31.33.64.33 1.48.33 3.16v8.4c0 1.68 0 2.52-.33 3.16-.28.56-.74 1.02-1.31 1.31-.64.33-1.48.33-3.16.33H7.8c-1.68 0-2.52 0-3.16-.33-.57-.29-1.02-.75-1.31-1.31-.33-.64-.33-1.48-.33-3.16V7.8c0-1.68 0-2.52.33-3.16.29-.57.75-1.02 1.31-1.31C5.28 3 6.12 3 7.8 3z"/>
              <path d="M9 3v18" />
            </svg>
          </button>
        )}

        <button className="top-bar-zoom-display" onClick={handleZoomToFit} title="Zoom to Fit">
          {zoomLevel}%
        </button>

        <button className="top-bar-btn top-bar-btn-small" onClick={handleZoomOut} title="Zoom Out">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </button>

        <button className="top-bar-btn top-bar-btn-small" onClick={handleZoomIn} title="Zoom In">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </button>
      </div>

      <div className="top-bar-right">
        <button className="top-bar-btn" onClick={handleUndo} title="Undo (Cmd+Z)">
          <img src={FlipBackwardIcon} alt="Undo" width="14" height="14" />
        </button>

        <button className="top-bar-btn" onClick={handleRedo} title="Redo (Cmd+Shift+Z)">
          <img src={FlipForwardIcon} alt="Redo" width="14" height="14" />
        </button>
      </div>
    </div>
  )
}
