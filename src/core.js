import { createDocument, Editor } from '@tiptap/core'
import { h } from './dom.js'
import { createExtensions } from './extensions.js'
import { IMAGE_TYPES, toImageUrl } from './images.js'
import { importWord } from './import-word.js'
import { countCharacters } from './limit.js'
import { printDocument } from './print.js'
import { createToolbar } from './toolbar.js'

// Dựng editor vào `root`. `options()` trả về props mới nhất, nên callback không bị cũ.
export function createWordEditor(root, options) {
  const abort = new AbortController()
  const initial = options()
  let editor
  let busy = false // đang đọc file Word
  let limitShown = null // giới hạn đang được báo ở thanh trạng thái
  let emitted = null // dữ liệu onChange gần nhất
  let lastValue = initial.value
  const editable = () => !busy && !options().readOnly && !options().disabled

  const status = h('span', { role: 'status' })
  const count = h('span')
  function setStatus(text, error = null) {
    limitShown = null
    status.textContent = text
    status.classList.toggle('error', !!error)
    if (error) options().onError?.(error)
  }

  async function insertImages(files, pos) {
    for (const file of files) {
      setStatus(`Đang tải ảnh ${file.name}…`)
      try {
        const src = await toImageUrl(file, options())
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
    busy = true
    editor.setEditable(false, false)
    setStatus(`Đang đọc ${file.name}…`)
    try {
      const { html, images, skipped } = await importWord(file, options())
      if (editor.isDestroyed) return { images, skipped }
      const { maxLength } = options()
      const length = countCharacters(createDocument(html, editor.schema))
      if (maxLength != null && length > maxLength) {
        throw Object.assign(new Error(`File có ${length} ký tự, vượt giới hạn ${maxLength}`), { shown: true })
      }
      editor.commands.setContent(html)
      setStatus(`Đã nhập ${file.name}: ${images} ảnh` + (skipped ? `, bỏ qua ${skipped} ảnh không hỗ trợ` : ''))
      return { images, skipped }
    } catch (e) {
      const error = e.shown ? e : new Error('Không đọc được file Word này', { cause: e })
      if (!editor.isDestroyed) setStatus(error.message, error)
      throw error
    } finally {
      busy = false
      if (!editor.isDestroyed) editor.setEditable(editable(), false)
      wordButton.disabled = false
    }
  }

  async function save() {
    const { onSave } = options()
    if (!onSave || saveButton.disabled || !editable()) return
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
  const printButton = button('In / PDF', print)
  wordButton.dataset.tool = 'openWord'
  printButton.dataset.tool = 'print'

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
  const header = h('div', { className: 'rwe-header' },
      h('div', { className: 'rwe-file' }, wordButton, printButton, saveButton), bar)
  root.append(
    header,
    h('div', { className: 'rwe-body' }, scroller, searchPanel),
    h('div', { className: 'rwe-footer' }, status, count),
    context, wordInput, imageInput,
  )

  editor = new Editor({
    element: scroller,
    extensions: createExtensions({
      insertImages,
      placeholder: () => options().placeholder ?? 'Nhập nội dung hoặc mở một file Word…',
      getLimit: () => options().maxLength,
      onLimitReached: (limit) => {
        setStatus(`Đã đạt giới hạn ${limit} ký tự`)
        limitShown = limit
      },
      allowBase64: !initial.uploadImage,
    }),
    content: initial.value ?? initial.defaultValue ?? '',
    editable: editable(),
    autofocus: initial.autoFocus ? 'end' : false,
    editorProps: { attributes: { class: 'rwe-content', 'aria-label': 'Nội dung tài liệu', spellcheck: String(!!initial.spellCheck) } },
  })
  createToolbar(editor, {
    root, bar, context, searchPanel, scroller, options, signal: abort.signal, pickImage: () => imageInput.click(),
  })

  // json và html chỉ tính khi app đọc tới, vì onChange chạy theo từng phím gõ.
  function snapshot() {
    const { doc } = editor.state
    const cache = {}
    return {
      editor,
      characters: countCharacters(doc),
      get json() { return (cache.json ??= doc.toJSON()) },
      get html() { return (cache.html ??= editor.getHTML()) },
      cache,
    }
  }
  function showCount() {
    const { maxLength } = options()
    const text = editor.getText({ blockSeparator: '\n' }).trim()
    const characters = countCharacters(editor.state.doc)
    count.textContent = `${characters}${maxLength != null ? `/${maxLength}` : ''} ký tự · ${text ? text.split(/\s+/).length : 0} từ`
    if (limitShown != null && (limitShown !== maxLength || characters < maxLength)) setStatus('')
    count.classList.toggle('error', maxLength != null && characters > maxLength)
  }
  editor.on('update', () => {
    showCount()
    const { cache, ...rest } = Object.getOwnPropertyDescriptors(snapshot())
    emitted = cache.value
    options().onChange?.(Object.defineProperties({}, rest))
  })

  function setContent(content) {
    editor.chain().setMeta('ignoreLimit', true).setContent(content ?? '', { emitUpdate: false }).run()
    emitted = null
    showCount()
  }

  // Focus tính cho cả khung: bấm thanh công cụ không bị coi là rời editor.
  root.addEventListener('focusin', (e) => {
    if (!root.contains(e.relatedTarget)) options().onFocus?.(editor)
  }, { signal: abort.signal })
  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget)) options().onBlur?.(editor)
  }, { signal: abort.signal })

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
    setContent,
    // Áp dụng props sau mỗi lần render.
    sync() {
      const { value, onSave, disabled, hiddenTools = [] } = options()
      if (editor.isEditable !== editable()) editor.setEditable(editable(), false)
      header.inert = !!disabled
      saveButton.hidden = !onSave
      header.querySelectorAll('[data-tool]').forEach((el) => { el.hidden = hiddenTools.includes(el.dataset.tool) })
      if (value !== lastValue) {
        lastValue = value
        // Bỏ qua khi app chỉ trả lại đúng dữ liệu vừa nhận từ onChange.
        const echoed = emitted && (value === emitted.json || value === emitted.html)
        if (value !== undefined && !echoed) setContent(value)
      }
      showCount()
    },
    destroy() {
      abort.abort()
      editor.destroy()
      root.replaceChildren()
    },
  }
}
