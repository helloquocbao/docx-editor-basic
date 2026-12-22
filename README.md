# docx-editor-basic

Trình soạn thảo kiểu Word cho React, mở được file `.docx`. Xây trên [TipTap](https://tiptap.dev) và [mammoth](https://github.com/mwilliamson/mammoth.js).

- Font, cỡ chữ, màu, căn lề, giãn dòng, thụt lề, danh sách, bảng, ảnh, liên kết, ngắt trang, tìm và thay
- Mở file Word ngay trên trình duyệt, không cần server chuyển đổi
- Ảnh chèn tay và ảnh trong file Word đều đi qua hàm upload của bạn
- In hoặc lưu PDF, chế độ chỉ xem, có kiểu TypeScript

## Cài đặt

Cần React 18 trở lên.

```bash
npm install github:helloquocbao/docx-editor-basic
```

## Dùng nhanh

```tsx
import { WordEditor } from 'docx-editor-basic'
import 'docx-editor-basic/style.css'

export function DocumentPage({ doc }) {
  return (
    <WordEditor
      defaultValue={doc.content}
      uploadImage={async (file) => {
        const body = new FormData()
        body.append('image', file)
        const res = await fetch('/api/images', { method: 'POST', body })
        if (!res.ok) throw new Error('Không tải được ảnh lên')
        return (await res.json()).url
      }}
      onSave={async ({ json, html }) => {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(json),
        })
        if (!res.ok) throw new Error('Server từ chối')
      }}
    />
  )
}
```

Mở tài liệu khác trên cùng trang thì thêm `key={doc.id}`, hoặc gọi `ref.current.setContent(...)`.

### Quản lý nội dung bằng state

```tsx
const [content, setContent] = useState(doc.content)

<WordEditor
  value={content}
  onChange={({ json }) => setContent(json)}
  maxLength={5000}
  disabled={saving}
/>
```

Truyền lại đúng `json` (hoặc `html`) vừa nhận, ngay trong `onChange`. Nếu debounce hoặc sao chép dữ liệu trước khi truyền về, editor sẽ coi đó là nội dung mới và con trỏ bị nhảy. Không cần điều khiển từ ngoài thì dùng `defaultValue` cho nhẹ.

## Props

| Prop | Ý nghĩa |
|---|---|
| `defaultValue` | Nội dung ban đầu: JSON đã lưu hoặc chuỗi HTML |
| `value` | Nội dung do app quản lý, dùng cùng `onChange` |
| `maxLength` | Số ký tự tối đa, không tính ảnh và xuống dòng. Gõ quá bị chặn, dán quá bị cắt, file Word quá dài báo lỗi |
| `disabled` | Khóa và làm mờ editor, vẫn hiện thanh công cụ |
| `readOnly` | Chỉ xem, ẩn thanh công cụ |
| `uploadImage(file)` | Trả về URL của ảnh. Không truyền thì ảnh nhúng base64 vào nội dung |
| `onSave({ json, html })` | Gọi khi bấm Lưu hoặc Ctrl+S. Không truyền thì ẩn nút Lưu |
| `onChange({ json, html, characters, editor })` | Gọi mỗi khi nội dung đổi |
| `onReady(editor)` | Gọi khi editor sẵn sàng |
| `onError(error)` | Gọi khi upload, mở file hoặc lưu bị lỗi |
| `onFocus(editor)`, `onBlur(editor)` | Vào hoặc rời khung editor. Bấm thanh công cụ không tính là rời |
| `maxImageSize` | Dung lượng tối đa của mỗi ảnh, tính bằng MB |
| `hiddenTools` | Các nút cần ẩn, ví dụ `['print', 'table', 'search']` |
| `autoFocus`, `spellCheck` | Mặc định tắt |
| `placeholder`, `height`, `id`, `className`, `style` | Giao diện. `height` mặc định `80vh` |

`hiddenTools` nhận: `openWord`, `print`, `undo`, `redo`, `style`, `font`, `fontSize`, `bold`, `italic`, `underline`, `strike`, `subscript`, `superscript`, `color`, `highlight`, `clearFormat`, `align`, `lineHeight`, `bulletList`, `orderedList`, `taskList`, `indent`, `image`, `table`, `link`, `quote`, `divider`, `pageBreak`, `search`. Prop này chỉ ẩn nút; phím tắt định dạng như Ctrl+B vẫn dùng được.

## Ref

```tsx
const ref = useRef<WordEditorRef>(null)
```

`getJSON()`, `getHTML()`, `setContent(content)`, `openWord(file)`, `print()`, `focus()`, và `editor` (đối tượng TipTap).

Chỉ cần chuyển Word sang HTML, không cần giao diện:

```ts
import { importWord } from 'docx-editor-basic'
const { html, images, skipped } = await importWord(file, { uploadImage })
```

## Upload ảnh

- `uploadImage` được gọi **ngay lúc chèn ảnh hoặc mở file Word**, trước khi bấm Lưu. Ảnh của tài liệu không được lưu sẽ còn lại trên server, nên cần dọn định kỳ.
- Không truyền `uploadImage` thì tiện để thử, nhưng dữ liệu lưu rất nặng.
- Server phải tự kiểm tra dung lượng và loại file. Thư viện chỉ lọc PNG, JPG, GIF, WebP ở phía trình duyệt.

## Lưu dữ liệu

Nên lưu **JSON** làm bản chính. Nếu lưu thêm HTML để hiển thị ở nơi khác, hãy lọc HTML ở server trước khi hiển thị.

## Giới hạn

- Chưa xuất ra `.docx`.
- Mở Word không giữ: màu chữ, header/footer, màu nền và độ rộng cột của bảng, cỡ ảnh đã thu nhỏ, font đặt trong style.
- Ảnh EMF, WMF, BMP bị bỏ qua và báo số lượng.
- Trang không tự chia khi nội dung dài quá một trang A4.
- Giao diện chỉ có tiếng Việt.

## Phát triển

```bash
npm install
npm run build              # sinh dist/, nhớ commit cùng mã nguồn
cd example && npm install && npm run dev   # http://localhost:5180
```

Trong `example` có sẵn `mau.docx` để thử.
