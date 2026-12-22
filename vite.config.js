import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'))
const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)]

export default defineConfig({
  build: {
    lib: { entry: 'src/index.js', formats: ['es', 'cjs'], fileName: 'index', cssFileName: 'style' },
    minify: false,
    rollupOptions: {
      // Không gộp thư viện ngoài: app dùng chung một bản React và TipTap.
      external: (id) => external.some((name) => id === name || id.startsWith(`${name}/`)),
      output: { banner: "'use client';" },
    },
  },
})
