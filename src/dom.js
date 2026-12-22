// Tạo phần tử DOM ngắn gọn.
export const h = (tag, props = {}, ...children) => {
  const { aria = {}, ...rest } = props
  const el = Object.assign(document.createElement(tag), rest)
  for (const [k, v] of Object.entries(aria)) el.setAttribute(`aria-${k}`, v)
  el.append(...children)
  return el
}
