import { Extension, Node } from '@tiptap/core'
import { FileHandler } from '@tiptap/extension-file-handler'
import { Image } from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Subscript } from '@tiptap/extension-subscript'
import { Superscript } from '@tiptap/extension-superscript'
import { TableCell, TableHeader, TableKit } from '@tiptap/extension-table'
import { TextAlign } from '@tiptap/extension-text-align'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { Placeholder } from '@tiptap/extensions'
import { StarterKit } from '@tiptap/starter-kit'
import { IMAGE_TYPES } from './images.js'
import { CharacterLimit } from './limit.js'
import { Search } from './search.js'

const BLOCKS = ['paragraph', 'heading']
export const MAX_INDENT = 8
export const INDENT_CM = 1.27

// Thụt lề và giãn dòng, lưu trên từng đoạn.
const ParagraphFormat = Extension.create({
  name: 'paragraphFormat',
  priority: 50, // để Tab trong danh sách và bảng được xử lý trước
  addGlobalAttributes() {
    return [{
      types: BLOCKS,
      attributes: {
        indent: {
          default: 0,
          parseHTML: (el) => Math.min(MAX_INDENT, Math.max(0, Number(el.dataset.indent) || 0)),
          renderHTML: ({ indent }) => indent
            ? { 'data-indent': indent, style: `margin-left: ${(indent * INDENT_CM).toFixed(2)}cm` } : {},
        },
        lineHeight: {
          default: null,
          parseHTML: (el) => el.style.lineHeight || null,
          renderHTML: ({ lineHeight }) => lineHeight ? { style: `line-height: ${lineHeight}` } : {},
        },
      },
    }]
  },
  addCommands() {
    return {
      changeIndent: (delta) => ({ state, tr, dispatch, commands }) => {
        for (const item of ['listItem', 'taskItem']) {
          if (this.editor.isActive(item)) return delta > 0 ? commands.sinkListItem(item) : commands.liftListItem(item)
        }
        let changed = false
        state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
          if (!BLOCKS.includes(node.type.name)) return
          const indent = Math.min(MAX_INDENT, Math.max(0, node.attrs.indent + delta))
          if (indent === node.attrs.indent) return
          changed = true
          if (dispatch) tr.setNodeAttribute(pos, 'indent', indent)
        })
        return changed
      },
      setLineHeight: (lineHeight) => ({ chain }) =>
        chain().updateAttributes('paragraph', { lineHeight }).updateAttributes('heading', { lineHeight }).run(),
    }
  },
  addKeyboardShortcuts() {
    return {
      Tab: () => { this.editor.commands.changeIndent(1); return true },
      'Shift-Tab': () => { this.editor.commands.changeIndent(-1); return true },
    }
  },
})

const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  parseHTML: () => [{ tag: 'div.page-break' }],
  renderHTML: () => ['div', { class: 'page-break' }],
  addCommands() {
    return { insertPageBreak: () => ({ commands }) => commands.insertContent([{ type: this.name }, { type: 'paragraph' }]) }
  },
  addKeyboardShortcuts() {
    return { 'Mod-Enter': () => this.editor.commands.insertPageBreak() }
  },
})

// Thư viện không vẽ lại ảnh khi width đổi từ bên ngoài (nút cỡ ảnh, hoàn tác).
const ResizableImage = Image.extend({
  addNodeView() {
    const create = this.parent?.()
    return create && ((props) => {
      const view = create(props)
      const update = view.update.bind(view)
      view.update = (node, ...rest) => {
        if (!update(node, ...rest)) return false
        view.element.style.width = node.attrs.width ? `${node.attrs.width}px` : ''
        return true
      }
      return view
    })
  },
})

const withBackground = (cell) => cell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      background: {
        default: null,
        parseHTML: (el) => el.style.backgroundColor || null,
        renderHTML: ({ background }) => background ? { style: `background-color: ${background}` } : {},
      },
    }
  },
})

export const createExtensions = ({ insertImages, placeholder, allowBase64, getLimit, onLimitReached }) => [
  StarterKit.configure({ link: { openOnClick: false, defaultProtocol: 'https' } }),
  TextStyleKit.configure({ lineHeight: false }),
  TextAlign.configure({ types: BLOCKS }),
  Subscript,
  Superscript,
  TaskList,
  TaskItem.configure({ nested: true }),
  ResizableImage.configure({
    inline: true,
    allowBase64,
    resize: { enabled: true, directions: ['bottom-right', 'bottom-left'], minWidth: 40, minHeight: 20, alwaysPreserveAspectRatio: true },
  }),
  TableKit.configure({ table: { resizable: true }, tableCell: false, tableHeader: false }),
  withBackground(TableCell),
  withBackground(TableHeader),
  Placeholder.configure({ placeholder }),
  FileHandler.configure({
    allowedMimeTypes: IMAGE_TYPES,
    onDrop: (_editor, files, pos) => insertImages(files, pos),
    onPaste: (_editor, files) => insertImages(files),
  }),
  CharacterLimit.configure({ getLimit, onReached: onLimitReached }),
  ParagraphFormat,
  PageBreak,
  Search,
]
