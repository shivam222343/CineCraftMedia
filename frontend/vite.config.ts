import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const currentDir = path.dirname(fileURLToPath(import.meta.url))

const readStaticBadgeUrls = () => {
  try {
    const dir = path.resolve(currentDir, 'public/media/vectorImages/badges')
    if (!fs.existsSync(dir)) return []
    return fs
      .readdirSync(dir)
      .filter((f) => /\.(png|jpe?g|webp|svg|gif)$/i.test(f))
      .map((f) => `/media/vectorImages/badges/${f}`)
  } catch {
    return []
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    __STATIC_BADGE_URLS__: JSON.stringify(readStaticBadgeUrls()),
  },
})
