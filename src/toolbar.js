import {
  Baseline, BetweenHorizontalEnd, BetweenHorizontalStart, BetweenVerticalEnd, BetweenVerticalStart, Bold,
  createElement as icon, Highlighter, Image, Italic, Link, List, ListIndentDecrease, ListIndentIncrease,
  ListOrdered, ListTodo, Minus, PaintBucket, Redo2, RemoveFormatting, Search, SeparatorHorizontal, Strikethrough,
  Subscript, Superscript, Table, TableCellsMerge, TableCellsSplit, TextAlignCenter, TextAlignEnd, TextAlignJustify,
  TextAlignStart, TextQuote, Underline, Undo2,
} from 'lucide'
import { h } from './dom.js'
import { searchKey } from './search.js'

const FONTS = ['Times New Roman', 'Arial', 'Calibri', 'Cambria', 'Georgia', 'Segoe UI', 'Tahoma', 'Verdana', 'Courier New']
const SIZES = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 36, 48]
const COLORS = [
  '#000000', '#434343', '#666666', '#999999', '#cccccc', '#ffffff',
  '#c00000', '#e06c00', '#bf9000', '#38761d', '#1155cc', '#741b7c',
  '#f4b6b6', '#f9cb9c', '#ffe599', '#b6d7a8', '#a9c8f5', '#d5b5e0',
]

export function createToolbar(editor, { root, bar, context, searchPanel, scroller, pickImage, options, signal }) {
  const updates = []
  const run = (fn) => fn(editor.chain().focus()).run()
  const cleanFont = (f) => (f || '').split(',')[0].replace(/["']/g, '').trim()

  // ---- Popover dùng chung ----
  let popover = null
  function closePopover() {
    popover?.el.remove()
    popover?.anchor.setAttribute('aria-expanded', 'false')
    popover = null
  }
  function togglePopover(anchor, build) {
    const same = popover?.anchor === anchor
    closePopover()
    if (same) return
    const el = h('div', { className: 'popover' })
    popover = { el, anchor }
    el.append(...build())
    root.append(el)
    const r = anchor.getBoundingClientRect()
    const box = root.getBoundingClientRect()
    el.style.top = `${r.bottom - box.top + 4}px`
    el.style.left = `${Math.max(8, Math.min(r.left - box.left, box.width - el.offsetWidth - 8))}px`
    anchor.setAttribute('aria-expanded', 'true')
    el.querySelector('input')?.focus()
  }
  document.addEventListener('mousedown', (e) => {
    if (popover && !popover.el.contains(e.target) && !popover.anchor.contains(e.target)) closePopover()
  }, { signal })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && popover) { e.stopPropagation(); closePopover(); editor.commands.focus() }
  })

  // ---- Thành phần ----
  function button(img, title, onclick, { active, enabled, menu } = {}) {
    const el = h('button', { type: 'button', className: 'tool', title, aria: { label: title } }, icon(img))
    if (menu) el.setAttribute('aria-expanded', 'false')
    el.onmousedown = (e) => e.preventDefault() // giữ vùng đang chọn
    el.onclick = () => onclick(el)
    if (active) updates.push(() => el.setAttribute('aria-pressed', active()))
    if (enabled) updates.push(() => { el.disabled = !enabled() })
    return el
  }
  const mark = (img, title, name, cmd) =>
    button(img, title, () => run((c) => c[cmd]()), { active: () => editor.isActive(name) })

  function select(title, options, read, apply, className = '') {
    const el = h('select', { title, className, aria: { label: title } })
    const add = (value, label) => el.append(h('option', { value, textContent: label }))
    options.forEach(([v, l]) => add(v, l))
    el.onchange = () => apply(el.value)
    updates.push(() => {
      const value = read()
      // File Word có thể mang font hoặc cỡ chữ ngoài danh sách.
      if (![...el.options].some((o) => o.value === value)) add(value, value.replace(/pt$/, ''))
      el.value = value
    })
    return el
  }

  function colorButton(img, title, read, apply) {
    const el = button(img, title, () => togglePopover(el, () => {
      const pick = (value) => { closePopover(); apply(value) }
      const custom = h('input', { type: 'color', value: '#1155cc' })
      custom.onchange = () => pick(custom.value)
      return [
        h('div', { className: 'swatches' }, ...COLORS.map((c) => {
          const s = h('button', { type: 'button', title: c, aria: { label: `Màu ${c}` }, onclick: () => pick(c) })
          s.style.setProperty("background", c, "important")
          return s
        })),
        h('div', { className: 'line' },
          h('button', { type: 'button', textContent: 'Bỏ màu', onclick: () => pick(null) }),
          h('label', {}, 'Màu khác ', custom)),
      ]
    }), { menu: true })
    const strip = h('span', { className: 'strip' })
    el.append(strip)
    updates.push(() => { strip.style.background = read() || 'transparent' })
    return el
  }

  const tool = (name, el) => { el.dataset.tool = name; return el }
  const group = (...items) => h('div', { className: 'group' }, ...items)
  const attr = (name) => editor.getAttributes('textStyle')[name]

  // ---- Bảng, liên kết, tìm kiếm ----
  const tableButton = button(Table, 'Chèn bảng', (el) => togglePopover(el, () => {
    const label = h('div', { className: 'caption', textContent: 'Chọn số hàng và cột' })
    const cells = []
    const grid = h('div', { className: 'grid' })
    for (let r = 1; r <= 8; r++) for (let c = 1; c <= 8; c++) {
      const cell = h('button', { type: 'button', aria: { label: `${r} hàng ${c} cột` } })
      cell.onmouseenter = cell.onfocus = () => {
        label.textContent = `${r} hàng × ${c} cột`
        cells.forEach((x) => x.el.classList.toggle('on', x.r <= r && x.c <= c))
      }
      cell.onclick = () => { closePopover(); run((ch) => ch.insertTable({ rows: r, cols: c, withHeaderRow: true })) }
      cells.push({ el: cell, r, c })
      grid.append(cell)
    }
    return [grid, label]
  }), { menu: true })

  const linkButton = button(Link, 'Liên kết (Ctrl+K)', (el) => togglePopover(el, () => {
    const input = h('input', { type: 'text', placeholder: 'https://…', value: editor.getAttributes('link').href || '', aria: { label: 'Địa chỉ liên kết' } })
    const form = h('form', { className: 'line' }, input, h('button', { type: 'submit', textContent: 'Áp dụng' }))
    if (editor.isActive('link')) {
      form.append(h('button', { type: 'button', textContent: 'Gỡ', onclick: () => { closePopover(); run((c) => c.extendMarkRange('link').unsetLink()) } }))
    }
    const error = h('div', { className: 'caption' })
    form.onsubmit = (e) => {
      e.preventDefault()
      let href = input.value.trim()
      if (!href) return
      if (!/^[a-z][a-z\d+.-]*:/i.test(href)) href = `https://${href}`
      if (!/^(https?|mailto|tel):/i.test(href)) { error.textContent = 'Địa chỉ không hợp lệ'; return }
      closePopover()
      if (editor.state.selection.empty && !editor.isActive('link')) {
        run((c) => c.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }))
      } else run((c) => c.extendMarkRange('link').setLink({ href }))
    }
    return [form, error]
  }), { active: () => editor.isActive('link'), menu: true })

  const [term, replacement] = searchPanel.querySelectorAll('input')
  const count = searchPanel.querySelector('output')
  function toggleSearch(open = searchPanel.hidden) {
    searchPanel.hidden = !open
    if (open) {
      const { from, to } = editor.state.selection
      const selected = editor.state.doc.textBetween(from, to, ' ')
      if (selected && selected.length < 80) term.value = selected
      editor.commands.setSearch(term.value)
      term.focus()
      term.select()
    } else {
      editor.commands.setSearch('')
      editor.commands.focus()
    }
  }
  term.oninput = () => editor.commands.setSearch(term.value)
  searchPanel.onkeydown = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); toggleSearch(false) }
    if (e.key === 'Enter' && e.target === term) editor.commands.searchStep(e.shiftKey ? -1 : 1)
  }
  const actions = {
    prev: () => editor.commands.searchStep(-1),
    next: () => editor.commands.searchStep(1),
    replace: () => editor.commands.replaceCurrent(replacement.value),
    all: () => editor.commands.replaceAll(replacement.value),
    close: () => toggleSearch(false),
  }
  searchPanel.onclick = (e) => actions[e.target.dataset.action]?.()
  updates.push(() => {
    const { term: t, matches, index } = searchKey.getState(editor.state)
    count.textContent = t ? (matches.length ? `${index + 1}/${matches.length}` : 'Không thấy') : ''
  })
  root.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !editor.isEditable) return
    if (e.key.toLowerCase() === 'f' && !options().hiddenTools?.includes('search')) { e.preventDefault(); toggleSearch(true) }
    if (e.key.toLowerCase() === 'k' && !linkButton.hidden) { e.preventDefault(); linkButton.click() }
  })

  // ---- Thanh chính ----
  const align = (img, title, value) => button(img, title, () => run((c) => c.setTextAlign(value)), {
    active: () => editor.isActive({ textAlign: value }) || (value === 'left' && !['center', 'right', 'justify'].some((a) => editor.isActive({ textAlign: a }))),
  })
  bar.append(
    group(
      tool('undo', button(Undo2, 'Hoàn tác (Ctrl+Z)', () => run((c) => c.undo()), { enabled: () => editor.can().undo() })),
      tool('redo', button(Redo2, 'Làm lại (Ctrl+Y)', () => run((c) => c.redo()), { enabled: () => editor.can().redo() }))),
    group(
      tool('style', select('Kiểu đoạn', [['0', 'Văn bản thường'], ...[1, 2, 3, 4].map((n) => [`${n}`, `Tiêu đề ${n}`])],
        () => `${editor.getAttributes('heading').level || 0}`,
        (v) => run((c) => (v === '0' ? c.setParagraph() : c.setHeading({ level: Number(v) }))))),
      tool('font', select('Font chữ', [['', 'Mặc định'], ...FONTS.map((f) => [f, f])], () => cleanFont(attr('fontFamily')),
        (v) => run((c) => (v ? c.setFontFamily(`"${v}"`) : c.unsetFontFamily())), 'font')),
      tool('fontSize', select('Cỡ chữ', [['', 'Cỡ'], ...SIZES.map((s) => [`${s}pt`, `${s}`])], () => attr('fontSize') || '',
        (v) => run((c) => (v ? c.setFontSize(v) : c.unsetFontSize())), 'size'))),
    group(
      tool('bold', mark(Bold, 'Đậm (Ctrl+B)', 'bold', 'toggleBold')),
      tool('italic', mark(Italic, 'Nghiêng (Ctrl+I)', 'italic', 'toggleItalic')),
      tool('underline', mark(Underline, 'Gạch chân (Ctrl+U)', 'underline', 'toggleUnderline')),
      tool('strike', mark(Strikethrough, 'Gạch ngang', 'strike', 'toggleStrike')),
      tool('subscript', mark(Subscript, 'Chỉ số dưới', 'subscript', 'toggleSubscript')),
      tool('superscript', mark(Superscript, 'Chỉ số trên', 'superscript', 'toggleSuperscript')),
      tool('color', colorButton(Baseline, 'Màu chữ', () => attr('color'), (v) => run((c) => (v ? c.setColor(v) : c.unsetColor())))),
      tool('highlight', colorButton(Highlighter, 'Tô nền chữ', () => attr('backgroundColor'), (v) => run((c) => (v ? c.setBackgroundColor(v) : c.unsetBackgroundColor())))),
      tool('clearFormat', button(RemoveFormatting, 'Xóa định dạng chữ', () => run((c) => c.unsetAllMarks())))),
    group(
      tool('align', align(TextAlignStart, 'Căn trái', 'left')),
      tool('align', align(TextAlignCenter, 'Căn giữa', 'center')),
      tool('align', align(TextAlignEnd, 'Căn phải', 'right')),
      tool('align', align(TextAlignJustify, 'Căn đều', 'justify')),
      tool('lineHeight', select('Giãn dòng', [['', 'Giãn dòng'], ...['1', '1.15', '1.5', '2', '2.5'].map((v) => [v, v])],
        () => editor.getAttributes('heading').lineHeight || editor.getAttributes('paragraph').lineHeight || '',
        (v) => run((c) => c.setLineHeight(v || null)), 'spacing'))),
    group(
      tool('bulletList', mark(List, 'Danh sách', 'bulletList', 'toggleBulletList')),
      tool('orderedList', mark(ListOrdered, 'Danh sách đánh số', 'orderedList', 'toggleOrderedList')),
      tool('taskList', mark(ListTodo, 'Danh sách việc', 'taskList', 'toggleTaskList')),
      tool('indent', button(ListIndentDecrease, 'Giảm thụt lề (Shift+Tab)', () => run((c) => c.changeIndent(-1)))),
      tool('indent', button(ListIndentIncrease, 'Tăng thụt lề (Tab)', () => run((c) => c.changeIndent(1))))),
    group(
      tool('image', button(Image, 'Chèn ảnh', pickImage)),
      tool('table', tableButton),
      tool('link', linkButton),
      tool('quote', mark(TextQuote, 'Trích dẫn', 'blockquote', 'toggleBlockquote')),
      tool('divider', button(Minus, 'Đường kẻ ngang', () => run((c) => c.setHorizontalRule()))),
      tool('pageBreak', button(SeparatorHorizontal, 'Ngắt trang (Ctrl+Enter)', () => run((c) => c.insertPageBreak()))),
      tool('search', button(Search, 'Tìm và thay (Ctrl+F)', () => toggleSearch()))),
  )

  // ---- Thanh ngữ cảnh: hiện khi đang ở trong bảng hoặc chọn ảnh ----
  const text = (label, fn) => {
    const el = h('button', { type: 'button', className: 'text', textContent: label, onclick: () => run(fn) })
    el.onmousedown = (e) => e.preventDefault()
    return el
  }
  const tableTool = (img, title, cmd) => button(img, title, () => run((c) => c[cmd]()), { enabled: () => editor.can()[cmd]() })
  const tableTools = h('div', { className: 'tools', role: 'toolbar', aria: { label: 'Công cụ bảng' } },
    tableTool(BetweenHorizontalEnd, 'Thêm hàng phía trên', 'addRowBefore'),
    tableTool(BetweenHorizontalStart, 'Thêm hàng phía dưới', 'addRowAfter'),
    tableTool(BetweenVerticalEnd, 'Thêm cột bên trái', 'addColumnBefore'),
    tableTool(BetweenVerticalStart, 'Thêm cột bên phải', 'addColumnAfter'),
    tableTool(TableCellsMerge, 'Gộp ô (kéo chọn nhiều ô trước)', 'mergeCells'),
    tableTool(TableCellsSplit, 'Tách ô', 'splitCell'),
    colorButton(PaintBucket, 'Màu nền ô',
      () => editor.getAttributes('tableCell').background || editor.getAttributes('tableHeader').background,
      (v) => run((c) => c.setCellAttribute('background', v))),
    text('Hàng tiêu đề', (c) => c.toggleHeaderRow()),
    text('Xóa hàng', (c) => c.deleteRow()),
    text('Xóa cột', (c) => c.deleteColumn()),
    text('Xóa bảng', (c) => c.deleteTable()))

  const PAGE = 642 // bề rộng vùng chữ của trang A4, tính bằng px
  const resize = (width) => (c) => {
    const pos = editor.state.selection.from
    return c.updateAttributes('image', { width, height: null }).setNodeSelection(pos) // giữ ảnh đang chọn
  }
  const imageTools = h('div', { className: 'tools', role: 'toolbar', aria: { label: 'Công cụ ảnh' } },
    ...[25, 50, 75, 100].map((p) => text(`${p}%`, resize(Math.round((PAGE * p) / 100)))),
    text('Cỡ gốc', resize(null)),
    text('Xóa ảnh', (c) => c.deleteSelection()))
  context.append(tableTools, imageTools)
  updates.push(() => {
    imageTools.hidden = editor.state.selection.node?.type.name !== 'image'
    tableTools.hidden = !imageTools.hidden || !editor.isActive('table')
    context.hidden = imageTools.hidden && tableTools.hidden
    placeContext()
  })

  // Thanh nổi bám theo bảng/ảnh; không đủ chỗ phía trên thì xuống phía dưới.
  function placeContext() {
    if (context.hidden) return
    const { selection } = editor.state
    let target
    if (!imageTools.hidden) target = editor.view.nodeDOM(selection.from)
    else {
      const dom = editor.view.domAtPos(selection.from).node
      target = (dom.nodeType === 1 ? dom : dom.parentElement).closest('table')
    }
    if (!target) return
    const r = target.getBoundingClientRect()
    const box = root.getBoundingClientRect()
    const view = scroller.getBoundingClientRect()
    const min = view.top + 6
    const max = view.bottom - context.offsetHeight - 6
    let top = r.top - context.offsetHeight - 8
    if (top < min) top = r.bottom + 8
    context.style.top = `${Math.max(min, Math.min(top, max)) - box.top}px`
    const left = r.left - box.left + r.width / 2 - context.offsetWidth / 2
    context.style.left = `${Math.max(8, Math.min(left, box.width - context.offsetWidth - 8))}px`
  }
  const moved = () => { closePopover(); placeContext() }
  scroller.addEventListener('scroll', moved, { passive: true })
  const observer = new ResizeObserver(moved)
  observer.observe(scroller)
  signal.addEventListener('abort', () => observer.disconnect())
  editor.view.dom.addEventListener('load', placeContext, true) // ảnh tải xong làm đổi vị trí

  const refresh = () => updates.forEach((fn) => fn())
  editor.on('transaction', refresh)
  refresh()
}
