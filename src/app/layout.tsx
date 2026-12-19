import type { ReactNode } from 'react'
import './globals.css'

export const metadata = { title: 'AI 視覺化轉換模組', description: '把含有數據的文字轉成可編輯的圖表' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body className="bg-light-background text-light-on-background font-body min-h-screen">{children}</body>
    </html>
  )
}
