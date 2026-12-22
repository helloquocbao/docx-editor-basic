import type { Editor, JSONContent } from '@tiptap/core'
import type { CSSProperties, ForwardRefExoticComponent, RefAttributes } from 'react'

export type { Editor, JSONContent }

/** Nhận file ảnh, trả về URL để hiển thị. */
export type UploadImage = (file: File) => Promise<string>

export interface WordImportResult {
  /** Số ảnh đã nhập. */
  images: number
  /** Số ảnh bị bỏ qua vì lỗi hoặc không hỗ trợ (EMF, WMF, BMP...). */
  skipped: number
}

export interface WordEditorProps {
  /** Nội dung ban đầu: JSON đã lưu hoặc chuỗi HTML. Đổi sau khi mount thì dùng `ref.setContent`. */
  defaultValue?: JSONContent | string
  /** Upload ảnh. Không truyền thì ảnh được nhúng base64 vào nội dung. Cần có từ lần render đầu. */
  uploadImage?: UploadImage
  /** Gọi khi bấm Lưu hoặc Ctrl+S. Không truyền thì ẩn nút Lưu. Ném lỗi để báo "Chưa lưu được". */
  onSave?: (data: { json: JSONContent; html: string }) => void | Promise<void>
  /** Gọi mỗi khi nội dung đổi. */
  onChange?: (editor: Editor) => void
  onReady?: (editor: Editor) => void
  onError?: (error: Error) => void
  /** Chỉ xem, ẩn thanh công cụ. */
  readOnly?: boolean
  placeholder?: string
  /** Chiều cao khung editor. Mặc định `80vh`. */
  height?: number | string
  className?: string
  style?: CSSProperties
}

export interface WordEditorRef {
  /** Đối tượng TipTap, dùng khi cần can thiệp sâu. */
  readonly editor: Editor | null
  getJSON(): JSONContent | null
  getHTML(): string
  /** Thay toàn bộ nội dung, không gọi `onChange`. */
  setContent(content: JSONContent | string): void
  openWord(file: File): Promise<WordImportResult>
  print(): void
  focus(): void
}

export declare const WordEditor: ForwardRefExoticComponent<WordEditorProps & RefAttributes<WordEditorRef>>

/** Chuyển file .docx sang HTML mà không cần hiện editor. Chỉ chạy trên trình duyệt. */
export declare function importWord(
  file: File,
  options?: { uploadImage?: UploadImage },
): Promise<WordImportResult & { html: string }>
