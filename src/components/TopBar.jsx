import { useEditor, useValue } from 'tldraw'
import './TopBar.css'

// Import icons
import SettingsIcon from '../icons/settings-01.svg'
import FlipBackwardIcon from '../icons/flip-backward.svg'
import FlipForwardIcon from '../icons/flip-forward.svg'
export function TopBar({ onOpenSettings, onOpenTrash, onToggleSidebar, isSidebarOpen, stateRef }) {
  const editor = useEditor()

  const handleUndo = () => {
    if (editor) editor.undo()
  }

  const handleRedo = () => {
    if (editor) editor.redo()
  }

  const handleZoomIn = () => {
    if (editor) editor.zoomIn()
  }

  const handleZoomOut = () => {
    if (editor) editor.zoomOut()
  }

  const handleZoomToFit = () => {
    if (editor) editor.zoomToFit()
  }

  // Get current zoom level reactively
  const zoomLevel = useValue(
    'zoom',
    () => (editor ? Math.round(editor.getCamera().z * 100) : 100),
    [editor]
  )

  return (
    <div className="top-bar">
      <div className="top-bar-left">
        {/* Settings */}
        <button className="top-bar-btn" onClick={onOpenSettings} title="Settings">
          <img src={SettingsIcon} alt="Settings" width="14" height="14" />
        </button>

        {/* Zoom Controls */}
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
        {/* Undo */}
        <button className="top-bar-btn" onClick={handleUndo} title="Undo (Cmd+Z)">
          <img src={FlipBackwardIcon} alt="Undo" width="14" height="14" />
        </button>

        {/* Redo */}
        <button className="top-bar-btn" onClick={handleRedo} title="Redo (Cmd+Shift+Z)">
          <img src={FlipForwardIcon} alt="Redo" width="14" height="14" />
        </button>

        {/* Sidebar Chat Toggle */}
        <button 
          className={`top-bar-btn ${isSidebarOpen ? 'top-bar-btn-active' : ''}`}
          onClick={onToggleSidebar} 
          title={isSidebarOpen ? "Close Sidebar Chat" : "Open Sidebar Chat"}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M7.79927 3H16.1993C17.8794 3 18.7195 3 19.3612 3.32698C19.9257 3.6146 20.3847 4.07354 20.6723 4.63803C20.9993 5.27976 20.9993 6.11984 20.9993 7.8V16.2C20.9993 17.8802 20.9993 18.7202 20.6723 19.362C20.3847 19.9265 19.9257 20.3854 19.3612 20.673C18.7195 21 17.8794 21 16.1993 21H7.79927C6.11911 21 5.27903 21 4.6373 20.673C4.07281 20.3854 3.61387 19.9265 3.32625 19.362C2.99927 18.7202 2.99927 17.8802 2.99927 16.2V7.8C2.99927 6.11984 2.99927 5.27976 3.32625 4.63803C3.61387 4.07354 4.07281 3.6146 4.6373 3.32698C5.27903 3 6.11911 3 7.79927 3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <rect x="13" y="3" width="8" height="18" rx="1.2" fill="currentColor"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
