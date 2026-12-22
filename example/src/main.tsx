import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { WordEditor, type JSONContent, type WordEditorRef } from 'docx-editor-basic'
import 'docx-editor-basic/style.css'

// Thay bằng API thật của bạn (S3, R2, MinIO...). URL blob: chỉ sống đến khi tải lại trang.
async function uploadImage(file: File): Promise<string> {
  return URL.createObjectURL(file)
}

function App() {
  const editor = useRef<WordEditorRef>(null)
  const [saved, setSaved] = useState<JSONContent | null>(null)
  const [version, setVersion] = useState(0)

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <h1>docx-editor-basic</h1>
      <WordEditor
        ref={editor}
        height="75vh"
        uploadImage={uploadImage}
        onSave={async ({ json }) => {
          // Dự án thật: await fetch('/api/documents/123', { method: 'PUT', body: JSON.stringify(json), ... })
          setSaved(json)
          setVersion((v) => v + 1)
        }}
      />
      {saved && (
        <>
          <h2>Dữ liệu nhận được từ onSave</h2>
          <textarea readOnly value={JSON.stringify(saved)} aria-label="JSON" style={{ width: '100%', height: 120 }} />
          <h2>Xem lại với readOnly</h2>
          <WordEditor key={version} readOnly defaultValue={saved} height={400} />
        </>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
