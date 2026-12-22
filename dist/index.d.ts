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

export interface ChangeData {
  readonly json: JSONContent
  readonly html: string
  /** Số ký tự, không tính ảnh và xuống dòng. */
  readonly characters: number
  readonly editor: Editor
}

/** Tên công cụ dùng cho `hiddenTools`. */
export type ToolName =
  | 'openWord' | 'print' | 'undo' | 'redo' | 'style' | 'font' | 'fontSize'
  | 'bold' | 'italic' | 'underline' | 'strike' | 'subscript' | 'superscript'
  | 'color' | 'highlight' | 'clearFormat' | 'align' | 'lineHeight'
  | 'bulletList' | 'orderedList' | 'taskList' | 'indent'
  | 'image' | 'table' | 'link' | 'quote' | 'divider' | 'pageBreak' | 'search'

export interface WordEditorProps {
  /** Nội dung ban đầu: JSON đã lưu hoặc chuỗi HTML. Đổi sau khi mount không có tác dụng. */
  defaultValue?: JSONContent | string
  /**
   * Nội dung do app quản lý. Trong `onChange`, lưu lại đúng `json` hoặc `html` nhận được
   * rồi truyền về đây ngay (không debounce, không sao chép).
   */
  value?: JSONContent | string
  /** Số ký tự tối đa. Gõ quá thì bị chặn, dán quá thì bị cắt, file Word quá dài thì báo lỗi. */
  maxLength?: number
  /** Khóa và làm mờ editor, vẫn hiện thanh công cụ. */
  disabled?: boolean
  /** Dung lượng tối đa của mỗi ảnh, tính bằng MB. */
  maxImageSize?: number
  /** Các công cụ cần ẩn khỏi thanh công cụ. */
  hiddenTools?: readonly ToolName[]
  autoFocus?: boolean
  /** Kiểm tra chính tả của trình duyệt. Mặc định tắt. */
  spellCheck?: boolean
  onFocus?: (editor: Editor) => void
  /** Gọi khi rời cả khung editor, không tính lúc bấm thanh công cụ. */
  onBlur?: (editor: Editor) => void
  /** Upload ảnh. Không truyền thì ảnh được nhúng base64 vào nội dung. Cần có từ lần render đầu. */
  uploadImage?: UploadImage
  /** Gọi khi bấm Lưu hoặc Ctrl+S. Không truyền thì ẩn nút Lưu. Ném lỗi để báo "Chưa lưu được". */
  onSave?: (data: { json: JSONContent; html: string }) => void | Promise<void>
  /** Gọi mỗi khi nội dung đổi. */
  onChange?: (data: ChangeData) => void
  onReady?: (editor: Editor) => void
  onError?: (error: Error) => void
  /** Chỉ xem, ẩn thanh công cụ. */
  readOnly?: boolean
  placeholder?: string
  /** Chiều cao khung editor. Mặc định `80vh`. */
  height?: number | string
  id?: string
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
  options?: { uploadImage?: UploadImage; maxImageSize?: number },
): Promise<WordImportResult & { html: string }>
