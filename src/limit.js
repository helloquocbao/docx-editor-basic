import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'

export const countCharacters = (doc) => doc.textBetween(0, doc.content.size).length

// Chặn nội dung vượt giới hạn. Dán quá dài thì cắt phần thừa.
export const CharacterLimit = Extension.create({
  name: 'characterLimit',
  addOptions: () => ({ getLimit: () => undefined, onReached: () => {} }),
  addProseMirrorPlugins() {
    const { getLimit, onReached } = this.options
    return [new Plugin({
      filterTransaction(tr, state) {
        const limit = getLimit()
        if (!tr.docChanged || limit == null || tr.getMeta('ignoreLimit') || tr.getMeta('history$')) return true
        const size = countCharacters(tr.doc)
        // Nội dung có sẵn đã dài quá thì vẫn cho sửa, miễn là không dài thêm.
        if (size <= limit || size <= countCharacters(state.doc)) return true
        onReached(limit)
        if (!tr.getMeta('paste')) return false
        const end = tr.selection.$head.pos
        tr.deleteRange(Math.max(0, end - (size - limit)), end)
        return countCharacters(tr.doc) <= limit
      },
    })]
  },
})
