import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { createWordEditor } from './core.js'

export const WordEditor = forwardRef(function WordEditor(props, ref) {
  const { className = '', style, height = '80vh', readOnly, disabled, id } = props
  const root = useRef(null)
  const instance = useRef(null)
  const latest = useRef(props)

  // Đặt trước effect tạo editor để callback luôn là bản mới nhất.
  useEffect(() => { latest.current = props })

  useEffect(() => {
    const created = createWordEditor(root.current, () => latest.current)
    instance.current = created
    latest.current.onReady?.(created.editor)
    return () => {
      instance.current = null
      created.destroy()
    }
  }, [])

  useEffect(() => { instance.current?.sync() })

  useImperativeHandle(ref, () => ({
    get editor() { return instance.current?.editor ?? null },
    getJSON: () => instance.current?.editor.getJSON() ?? null,
    getHTML: () => instance.current?.editor.getHTML() ?? '',
    setContent: (content) => instance.current?.setContent(content),
    openWord: (file) => instance.current
      ? instance.current.openWord(file) : Promise.reject(new Error('Editor chưa sẵn sàng')),
    print: () => instance.current?.print(),
    focus: () => { instance.current?.editor.commands.focus() },
  }), [])

  return (
    <div
      ref={root}
      id={id}
      aria-disabled={disabled || undefined}
      className={['rwe', readOnly && 'rwe-readonly', disabled && 'rwe-disabled', className].filter(Boolean).join(' ')}
      style={{ height, ...style }}
    />
  )
})
