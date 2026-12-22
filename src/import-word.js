import DOMPurify from 'dompurify'
import { INDENT_CM, MAX_INDENT } from './extensions.js'
import { toImageUrl } from './images.js'

const ALIGN = { center: 'center', right: 'right', end: 'right', both: 'justify', distribute: 'justify' }
const HIGHLIGHT = {
  yellow: '#ffff00', green: '#00ff00', cyan: '#00ffff', magenta: '#ff00ff', blue: '#0000ff', red: '#ff0000',
  darkBlue: '#000080', darkCyan: '#008080', darkGreen: '#008000', darkMagenta: '#800080', darkRed: '#800000',
  darkYellow: '#808000', darkGray: '#808080', lightGray: '#c0c0c0', black: '#000000',
}
const BASE_STYLES = [
  'u => u',
  'strike => s',
  "br[type='page'] => hr.page-break", // mammoth bỏ thẻ rỗng, trừ thẻ như hr
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
  ...Object.keys(HIGHLIGHT).map((c) => `highlight[color='${c}'] => span.hl-${c}`),
]

// mammoth đọc được font, cỡ chữ, căn lề nhưng không đưa vào HTML. Ta gắn mỗi tổ hợp
// định dạng với một tên style riêng, để mammoth xuất ra class, rồi đổi class thành CSS.
function formatCollector(mammoth) {
  const styles = new Map() // class -> CSS
  const rules = new Map() // khóa -> tên style
  function register(kind, target, css) {
    const key = JSON.stringify([kind, target, css])
    if (!rules.has(key)) {
      const name = `fmt${rules.size}`
      styles.set(name, css)
      rules.set(key, { name, rule: `${kind}[style-name='${name}'] => ${target}.${name}${kind === 'p' ? ':fresh' : ''}` })
    }
    return rules.get(key).name
  }

  const paragraph = mammoth.transforms.paragraph((p) => {
    if (p.numbering) return p // để mammoth tự dựng danh sách
    const css = {}
    if (ALIGN[p.alignment]) css.textAlign = ALIGN[p.alignment]
    const cm = Number(p.indent?.start) / 567
    const indent = Math.min(MAX_INDENT, Math.round(cm / INDENT_CM))
    if (indent > 0) css.indent = indent
    if (!Object.keys(css).length) return p
    const level = /^heading ([1-6])$/i.exec(p.styleName || '')?.[1] ||
      { title: 1, subtitle: 2 }[p.styleName?.toLowerCase()]
    return { ...p, styleId: null, styleName: register('p', level ? `h${level}` : 'p', css) }
  })
  const run = mammoth.transforms.run((r) => {
    const css = {}
    const font = r.font?.replace(/[^\p{L}\p{N} _-]/gu, '').trim()
    if (font) css.fontFamily = `"${font}"`
    if (r.fontSize) css.fontSize = `${r.fontSize}pt`
    return Object.keys(css).length ? { ...r, styleId: null, styleName: register('r', 'span', css) } : r
  })
  return {
    styles,
    transform: (doc) => run(paragraph(doc)),
    styleMap: () => [...[...rules.values()].map((r) => r.rule), ...BASE_STYLES],
  }
}

// Trả về HTML sạch; ảnh trong file Word được upload và thay bằng URL.
export async function importWord(file, { uploadImage } = {}) {
  // Chỉ tải mammoth khi thật sự mở file Word, để trang chính nhẹ hơn.
  const module = await import('mammoth/mammoth.browser.js')
  const mammoth = module.default ?? module
  const arrayBuffer = await file.arrayBuffer()
  const formats = formatCollector(mammoth)
  const urls = []
  let skipped = 0

  // Lượt 1 chỉ gom định dạng (style map phải có trước khi chuyển đổi), không đụng tới ảnh.
  await mammoth.convertToHtml({ arrayBuffer }, {
    transformDocument: formats.transform,
    convertImage: mammoth.images.imgElement(async () => ({ src: '' })),
  })

  const { value } = await mammoth.convertToHtml({ arrayBuffer }, {
    transformDocument: formats.transform,
    styleMap: formats.styleMap(),
    convertImage: mammoth.images.imgElement(async (image) => {
      try {
        const buffer = await image.readAsArrayBuffer()
        const url = await toImageUrl(new File([buffer], 'word-image', { type: image.contentType }), uploadImage)
        // Gắn URL thật sau khi lọc HTML, vì bộ lọc bỏ các dạng như blob:
        return { src: `word-image-${urls.push(url) - 1}` }
      } catch (e) {
        // Một ảnh hỏng hoặc không hỗ trợ (EMF, WMF...) không làm hỏng cả lần nhập.
        console.warn('Bỏ qua ảnh trong file Word:', image.contentType, e)
        skipped++
        return { src: '' }
      }
    }),
  })

  const root = DOMPurify.sanitize(value, { RETURN_DOM: true })
  root.querySelectorAll('img:not([src]), img[src=""]').forEach((img) => img.remove())
  urls.forEach((url, i) => {
    root.querySelectorAll(`img[src="word-image-${i}"]`).forEach((img) => img.setAttribute('src', url))
  })
  root.querySelectorAll('hr.page-break').forEach((hr) => {
    // hr nằm trong <p> nên trình duyệt tách ra, để lại <p> rỗng hai bên
    for (const side of [hr.previousElementSibling, hr.nextElementSibling]) {
      if (side?.tagName === 'P' && !side.hasChildNodes()) side.remove()
    }
    const div = document.createElement('div')
    div.className = 'page-break'
    hr.replaceWith(div)
  })
  for (const [name, { indent, ...css }] of formats.styles) {
    root.querySelectorAll(`.${name}`).forEach((el) => {
      Object.assign(el.style, css)
      if (indent) el.dataset.indent = indent
    })
  }
  for (const [name, color] of Object.entries(HIGHLIGHT)) {
    root.querySelectorAll(`.hl-${name}`).forEach((el) => { el.style.backgroundColor = color })
  }
  return { html: root.innerHTML, images: urls.length, skipped }
}
