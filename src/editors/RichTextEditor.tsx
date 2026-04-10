import { useCallback, useEffect, useRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextStyle from '@tiptap/extension-text-style'
import { FontFamily } from '@tiptap/extension-font-family'
import { Color } from '@tiptap/extension-color'
import Underline from '@tiptap/extension-underline'
import type { RichTextNode } from '../shapes/customShapeTypes'
import { loadFont, getFontFamilyCSS } from '../typography'
import './RichTextEditor.css'

interface RichTextEditorProps {
  content: RichTextNode | string
  onChange: (content: RichTextNode) => void
  onBlur?: () => void
  fontFamily?: string
  fontSize?: number
  fontWeight?: number
  lineHeight?: number
  letterSpacing?: number
  textColor?: string
  editable?: boolean
  autoFocus?: boolean
  className?: string
}

export function RichTextEditor({
  content,
  onChange,
  onBlur,
  fontFamily = 'Inter',
  fontSize = 24,
  fontWeight = 400,
  lineHeight = 1.35,
  letterSpacing = 0,
  textColor = '#FFFFFF',
  editable = true,
  autoFocus = false,
  className = '',
}: RichTextEditorProps) {
  const isInternalUpdate = useRef(false)

  // Load the base font
  useEffect(() => {
    loadFont(fontFamily)
  }, [fontFamily])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Disable some features we don't need
        heading: false,
        codeBlock: false,
        blockquote: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
        horizontalRule: false,
      }),
      TextStyle,
      FontFamily,
      Color,
      Underline,
    ],
    content: typeof content === 'string' ? content : content,
    editable,
    autofocus: autoFocus,
    onUpdate: ({ editor }) => {
      if (isInternalUpdate.current) return
      const json = editor.getJSON() as RichTextNode
      onChange(json)
    },
    onBlur: () => {
      onBlur?.()
    },
    editorProps: {
      attributes: {
        class: `rich-text-editor-content ${className}`,
        style: `
          font-family: ${getFontFamilyCSS(fontFamily)};
          font-size: ${fontSize}px;
          font-weight: ${fontWeight};
          line-height: ${lineHeight};
          letter-spacing: ${letterSpacing}px;
          color: ${textColor};
        `,
      },
    },
  })

  // Update editor content when prop changes
  useEffect(() => {
    if (editor && content) {
      const currentContent = editor.getJSON()
      const newContent = typeof content === 'string' ? content : content

      // Only update if content is different
      if (JSON.stringify(currentContent) !== JSON.stringify(newContent)) {
        isInternalUpdate.current = true
        editor.commands.setContent(newContent)
        isInternalUpdate.current = false
      }
    }
  }, [editor, content])

  // Update editor styles when props change
  useEffect(() => {
    if (editor) {
      editor.setOptions({
        editorProps: {
          attributes: {
            class: `rich-text-editor-content ${className}`,
            style: `
              font-family: ${getFontFamilyCSS(fontFamily)};
              font-size: ${fontSize}px;
              font-weight: ${fontWeight};
              line-height: ${lineHeight};
              letter-spacing: ${letterSpacing}px;
              color: ${textColor};
            `,
          },
        },
      })
    }
  }, [editor, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textColor, className])

  // Update editable state
  useEffect(() => {
    if (editor) {
      editor.setEditable(editable)
    }
  }, [editor, editable])

  if (!editor) {
    return null
  }

  return (
    <div className="rich-text-editor">
      <EditorContent editor={editor} />
    </div>
  )
}

// Utility functions for formatting controls
export function useRichTextFormatting(editor: ReturnType<typeof useEditor>) {
  const toggleBold = useCallback(() => {
    editor?.chain().focus().toggleBold().run()
  }, [editor])

  const toggleItalic = useCallback(() => {
    editor?.chain().focus().toggleItalic().run()
  }, [editor])

  const toggleUnderline = useCallback(() => {
    editor?.chain().focus().toggleUnderline().run()
  }, [editor])

  const toggleStrike = useCallback(() => {
    editor?.chain().focus().toggleStrike().run()
  }, [editor])

  const setFontFamily = useCallback((fontFamily: string) => {
    loadFont(fontFamily).then(() => {
      editor?.chain().focus().setFontFamily(fontFamily).run()
    })
  }, [editor])

  const setColor = useCallback((color: string) => {
    editor?.chain().focus().setColor(color).run()
  }, [editor])

  const isBold = editor?.isActive('bold') ?? false
  const isItalic = editor?.isActive('italic') ?? false
  const isUnderline = editor?.isActive('underline') ?? false
  const isStrike = editor?.isActive('strike') ?? false

  return {
    toggleBold,
    toggleItalic,
    toggleUnderline,
    toggleStrike,
    setFontFamily,
    setColor,
    isBold,
    isItalic,
    isUnderline,
    isStrike,
  }
}

export default RichTextEditor
