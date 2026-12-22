import contentCss from './content.css?inline'

// In riêng tài liệu trong iframe ẩn, không dính phần còn lại của trang web.
export function printDocument(html) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden'
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><title></title><style>${contentCss}
@page { size: A4; margin: 20mm }
body { margin: 0 }
.rwe-content { print-color-adjust: exact; -webkit-print-color-adjust: exact }
.rwe-content .page-break { height: 0; margin: 0; break-after: page; box-shadow: none }
</style><div class="rwe-content">${html}</div>`
  frame.onload = () => { // chạy sau khi ảnh đã tải xong
    frame.contentDocument.title = document.title
    frame.contentWindow.onafterprint = () => setTimeout(() => frame.remove())
    frame.contentWindow.focus()
    frame.contentWindow.print()
  }
  document.body.append(frame)
}
