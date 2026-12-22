import { defineConfig } from 'vite'

// Ví dụ liên kết thẳng tới thư mục cha, nên phải ép dùng chung một bản React.
export default defineConfig({ resolve: { dedupe: ['react', 'react-dom'] } })
