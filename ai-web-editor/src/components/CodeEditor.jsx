import { useRef, useEffect } from 'react'
import Editor from '@monaco-editor/react'

function CodeEditor({ code, language, onChange, highlightLine, onEditorReady }) {
  const editorRef = useRef(null)
  const decorationsRef = useRef([])

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor
    
    // Notify parent that editor is ready
    if (onEditorReady) {
      onEditorReady(editor, monaco)
    }
  }

  const handleEditorChange = (value) => {
    if (value !== undefined) {
      onChange(value)
    }
  }

  // Handle line highlighting
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return

    // Clear previous decorations
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [])

    if (highlightLine && highlightLine.startLine) {
      const { startLine, endLine } = highlightLine
      const actualEndLine = endLine || startLine

      // Add new decoration
      decorationsRef.current = editor.deltaDecorations([], [
        {
          range: {
            startLineNumber: startLine,
            startColumn: 1,
            endLineNumber: actualEndLine,
            endColumn: 1
          },
          options: {
            isWholeLine: true,
            className: 'highlighted-line',
            glyphMarginClassName: 'highlighted-glyph'
          }
        }
      ])

      // Scroll to the highlighted line
      editor.revealLineInCenter(startLine)
    }
  }, [highlightLine])

  // Map our language names to Monaco language IDs
  const getMonacoLanguage = (lang) => {
    switch (lang) {
      case 'html': return 'html'
      case 'css': return 'css'
      case 'javascript': return 'javascript'
      case 'json': return 'json'
      default: return 'plaintext'
    }
  }

  return (
    <Editor
      height="100%"
      language={getMonacoLanguage(language)}
      value={code}
      onChange={handleEditorChange}
      onMount={handleEditorDidMount}
      theme="vs-dark"
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        wordWrap: 'on',
        automaticLayout: true,
        scrollBeyondLastLine: false,
        padding: { top: 16 },
        tabSize: 2,
        glyphMargin: true,
      }}
    />
  )
}

export default CodeEditor