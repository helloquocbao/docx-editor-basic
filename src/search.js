import { Extension } from '@tiptap/core'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export const searchKey = new PluginKey('search')

function findMatches(doc, term) {
  const matches = []
  const needle = term.toLowerCase()
  if (!needle) return matches
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return
    // Ảnh, xuống dòng chiếm đúng 1 ký tự nên vị trí chuỗi khớp vị trí tài liệu.
    const text = node.textBetween(0, node.content.size, undefined, '\ufffc').toLowerCase()
    for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + needle.length)) {
      matches.push({ from: pos + 1 + i, to: pos + 1 + i + needle.length })
    }
    return false
  })
  return matches
}

export const Search = Extension.create({
  name: 'search',
  addProseMirrorPlugins() {
    return [new Plugin({
      key: searchKey,
      state: {
        init: () => ({ term: '', index: 0, matches: [] }),
        apply(tr, old, _prev, state) {
          const meta = tr.getMeta(searchKey)
          if (!meta && !tr.docChanged) return old
          const term = meta?.term ?? old.term
          const matches = findMatches(state.doc, term)
          const index = Math.min(meta?.index ?? old.index, Math.max(0, matches.length - 1))
          return { term, index, matches }
        },
      },
      props: {
        decorations(state) {
          const { matches, index } = searchKey.getState(state)
          return DecorationSet.create(state.doc, matches.map((m, i) =>
            Decoration.inline(m.from, m.to, { class: i === index ? 'match current' : 'match' })))
        },
      },
    })]
  },
  addCommands() {
    const go = (tr, state, index) => {
      const { matches } = searchKey.getState(state)
      if (!matches.length) return false
      const i = (index + matches.length) % matches.length
      tr.setMeta(searchKey, { index: i })
        .setSelection(TextSelection.create(tr.doc, matches[i].from, matches[i].to)).scrollIntoView()
      return true
    }
    return {
      setSearch: (term) => ({ tr }) => { tr.setMeta(searchKey, { term, index: 0 }); return true },
      searchStep: (delta) => ({ tr, state }) => go(tr, state, searchKey.getState(state).index + delta),
      replaceCurrent: (text) => ({ tr, state }) => {
        const { matches, index } = searchKey.getState(state)
        if (!matches.length) return false
        tr.insertText(text, matches[index].from, matches[index].to)
        return true
      },
      replaceAll: (text) => ({ tr, state }) => {
        const { matches } = searchKey.getState(state)
        for (const m of [...matches].reverse()) tr.insertText(text, m.from, m.to)
        return matches.length > 0
      },
    }
  },
})
