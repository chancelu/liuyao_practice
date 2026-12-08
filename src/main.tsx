import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { Analytics } from '@vercel/analytics/react'
import './index.css'
import App from './App.tsx'
import { I18nProvider } from './lib/i18n'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <App />
      </I18nProvider>
      <Analytics />
    </BrowserRouter>
  </StrictMode>,
)

// 标记挂载成功，供 index.html 的启动兜底（蓝屏诊断）判定
;(window as unknown as { __APP_MOUNTED__?: boolean }).__APP_MOUNTED__ = true
document.getElementById('boot-fallback')?.remove()
// 预渲染的总览落地页（无 JS 时可见）已在应用挂载后由 React 版本（「关于专业版」）接替，移除避免重复
document.getElementById('pro-landing')?.remove()
