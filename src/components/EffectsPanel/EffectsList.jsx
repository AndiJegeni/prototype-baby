/**
 * EffectsList Component
 * Draggable list of effects with reorder support
 */

import React, { useState, useCallback } from 'react'
import EffectItem from './EffectItem'

/**
 * Simple drag-and-drop list without external dependencies
 * Uses native HTML5 drag and drop
 */
export function EffectsList({
  effects,
  onToggle,
  onUpdate,
  onDelete,
  onReorder,
}) {
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)

  const handleDragStart = useCallback((e, index) => {
    setDraggedIndex(index)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', index.toString())
    // Add dragging class after a short delay for visual feedback
    setTimeout(() => {
      e.target.classList.add('dragging')
    }, 0)
  }, [])

  const handleDragEnd = useCallback((e) => {
    e.target.classList.remove('dragging')
    setDraggedIndex(null)
    setDragOverIndex(null)
  }, [])

  const handleDragOver = useCallback((e, index) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (draggedIndex !== null && draggedIndex !== index) {
      setDragOverIndex(index)
    }
  }, [draggedIndex])

  const handleDragLeave = useCallback(() => {
    setDragOverIndex(null)
  }, [])

  const handleDrop = useCallback((e, toIndex) => {
    e.preventDefault()
    const fromIndex = parseInt(e.dataTransfer.getData('text/plain'))

    if (fromIndex !== toIndex && !isNaN(fromIndex)) {
      onReorder(fromIndex, toIndex)
    }

    setDraggedIndex(null)
    setDragOverIndex(null)
  }, [onReorder])

  if (!effects || effects.length === 0) {
    return (
      <div className="effects-list empty">
        <p>No effects added</p>
        <p className="hint">Click "Add Effect" to get started</p>
        <style>{`
          .effects-list.empty {
            padding: 24px;
            text-align: center;
            color: rgba(255, 255, 255, 0.5);
          }
          .effects-list.empty p {
            margin: 0;
            font-size: 12px;
          }
          .effects-list.empty .hint {
            margin-top: 4px;
            font-size: 11px;
            opacity: 0.7;
          }
        `}</style>
      </div>
    )
  }

  return (
    <div className="effects-list">
      {effects.map((effect, index) => (
        <div
          key={effect.id}
          className={`effect-wrapper ${dragOverIndex === index ? 'drag-over' : ''} ${draggedIndex === index ? 'dragging' : ''}`}
          draggable
          onDragStart={(e) => handleDragStart(e, index)}
          onDragEnd={handleDragEnd}
          onDragOver={(e) => handleDragOver(e, index)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, index)}
        >
          <EffectItem
            effect={effect}
            index={index}
            onToggle={onToggle}
            onUpdate={onUpdate}
            onDelete={onDelete}
            dragHandleProps={{
              onMouseDown: (e) => e.stopPropagation(),
            }}
          />
        </div>
      ))}

      <style>{`
        .effects-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .effect-wrapper {
          transition: transform 0.15s, opacity 0.15s;
        }

        .effect-wrapper.dragging {
          opacity: 0.5;
          transform: scale(0.98);
        }

        .effect-wrapper.drag-over {
          transform: translateY(4px);
        }

        .effect-wrapper.drag-over::before {
          content: '';
          position: absolute;
          top: -4px;
          left: 0;
          right: 0;
          height: 2px;
          background: #6366f1;
          border-radius: 1px;
        }
      `}</style>
    </div>
  )
}

export default EffectsList
