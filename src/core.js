import { Editor } from '@tiptap/core'
import { h } from './dom.js'
import { createExtensions } from './extensions.js'
import { IMAGE_TYPES, toImageUrl } from './images.js'
import { importWord } from './import-word.js'
import { printDocument } from './print.js'
import { createToolbar } from './toolbar.js'

// Dựng editor vào `root`. `options()` trả về props mới nhất, nên callback không bị cũ.
export function createWordEditor(root, options) {
  const abort = new AbortController()
  const initial = options()
  let editor

  const status = h('span', { role: 'status' })
  const count = h('span')
  function setStatus(text, error = null) {
    status.textContent = text
    status.classList.toggle('error', !!error)
    if (error) options().onError?.(error)
  }

  async function insertImages(files, pos) {
    for (const file of files) {
      setStatus(`Đang tải ảnh ${file.name}…`)
      try {
        const src = await toImageUrl(file, options().uploadImage)
        if (editor.isDestroyed) return
        const at = Math.min(pos ?? editor.state.selection.to, editor.state.doc.content.size)
        editor.chain().insertContentAt(at, { type: 'image', attrs: { src, alt: file.name } }).focus().run()
        setStatus('Đã chèn ảnh')
      } catch (e) {
        if (!editor.isDestroyed) setStatus(`${file.name}: ${e.message}`, e)
        return
      }
    }
  }

  async function openWord(file) {
    if (!/\.docx$/i.test(file.name)) {
      const error = new Error('Chỉ hỗ trợ file .docx')
      setStatus(error.message, error)
      throw error
    }
    wordButton.disabled = true
    editor.setEditable(false, false)
    setStatus(`Đang đọc ${file.name}…`)
    try {
      const { html, images, skipped } = await importWord(file, { uploadImage: options().uploadImage })
      if (editor.isDestroyed) return { images, skipped }
      editor.commands.setContent(html)
      setStatus(`Đã nhập ${file.name}: ${images} ảnh` + (skipped ? `, bỏ qua ${skipped} ảnh không hỗ trợ` : ''))
      return { images, skipped }
    } catch (e) {
      const error = new Error('Không đọc được file Word này', { cause: e })
      if (!editor.isDestroyed) setStatus(error.message, error)
      throw error
    } finally {
      if (!editor.isDestroyed) editor.setEditable(!options().readOnly, false)
      wordButton.disabled = false
    }
  }

  async function save() {
    const { onSave } = options()
    if (!onSave || saveButton.disabled) return
    saveButton.disabled = true
    setStatus('Đang lưu…')
    try {
      await onSave({ json: editor.getJSON(), html: editor.getHTML() })
      setStatus('Đã lưu')
    } catch (e) {
      setStatus(`Chưa lưu được: ${e?.message ?? e}`, e instanceof Error ? e : new Error(String(e)))
    } finally {
      saveButton.disabled = false
    }
  }

  const print = () => printDocument(editor.getHTML())

  // ---- Khung giao diện ----
  const picker = (accept, multiple, onFiles) => {
    const input = h('input', { type: 'file', accept, multiple, hidden: true })
    input.onchange = () => {
      const files = [...input.files]
      input.value = '' // cho phép chọn lại đúng file vừa rồi
      if (files.length) onFiles(files)
    }
    return input
  }
  const wordInput = picker('.docx', false, ([file]) => openWord(file).catch(() => {})) // lỗi đã hiện ở thanh trạng thái
  const imageInput = picker(IMAGE_TYPES.join(','), true, (files) => insertImages(files))
  const button = (textContent, onclick, className = 'text') => h('button', { type: 'button', className, textContent, onclick })
  const wordButton = button('Mở file Word', () => wordInput.click())
  const saveButton = button('Lưu', save, 'text primary')
  saveButton.hidden = !initial.onSave

  const bar = h('div', { className: 'rwe-toolbar', role: 'toolbar', aria: { label: 'Định dạng' } })
  const context = h('div', { className: 'rwe-context', hidden: true })
  const action = (label, name) => {
    const el = button(label)
    el.dataset.action = name
    return el
  }
  const field = (label) => h('input', { type: 'text', placeholder: label, aria: { label } })
  const searchPanel = h('div', { className: 'rwe-search', role: 'search', hidden: true },
    h('div', { className: 'line' }, field('Tìm'), h('output'), action('Trước', 'prev'), action('Sau', 'next'), action('Đóng', 'close')),
    h('div', { className: 'line' }, field('Thay bằng'), action('Thay', 'replace'), action('Thay tất cả', 'all')))
  const scroller = h('div', { className: 'rwe-scroll' })
  const elements = [
    h('div', { className: 'rwe-header' },
      h('div', { className: 'rwe-file' }, wordButton, button('In / PDF', print), saveButton), bar),
    h('div', { className: 'rwe-body' }, scroller, searchPanel),
    h('div', { className: 'rwe-footer' }, status, count),
    context, wordInput, imageInput,
  ]
  root.append(...elements)

  editor = new Editor({
    element: scroller,
    extensions: createExtensions({
      insertImages,
      placeholder: initial.placeholder ?? 'Nhập nội dung hoặc mở một file Word…',
      allowBase64: !initial.uploadImage,
    }),
    content: initial.defaultValue ?? '',
    editable: !initial.readOnly,
    editorProps: { attributes: { class: 'rwe-content', 'aria-label': 'Nội dung tài liệu', spellcheck: 'false' } },
  })
  createToolbar(editor, {
    root, bar, context, searchPanel, scroller, signal: abort.signal, pickImage: () => imageInput.click(),
  })

  function countWords() {
    const text = editor.getText({ blockSeparator: '\n' }).trim()
    count.textContent = `${text ? text.split(/\s+/).length : 0} từ`
  }
  countWords()
  editor.on('update', () => {
    countWords()
    options().onChange?.(editor)
  })
  root.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && options().onSave) {
      e.preventDefault()
      save()
    }
  }, { signal: abort.signal })

  return {
    editor,
    print,
    openWord,
    setContent(content) {
      editor.commands.setContent(content, { emitUpdate: false })
      countWords()
    },
    sync({ readOnly, onSave }) {
      if (editor.isEditable === !!readOnly) editor.setEditable(!readOnly, false)
      saveButton.hidden = !onSave
    },
    destroy() {
      abort.abort()
      editor.destroy()
      root.replaceChildren()
    },
  }
}
