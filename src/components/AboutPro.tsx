// 「关于专业版」面板：顶栏品牌区的小链接，展开后按需加载总览落地页文案（当前语言）。
// 与构建期写进 /pro/ 的总览内容同源（src/landings/content），所以应用内可见、爬虫也可读。
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';

const AboutProPanel = lazy(() => import('./AboutProPanel').then((m) => ({ default: m.AboutProPanel })));

export function AboutPro() {
  const { t } = useI18n();
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);

  // 展开时：点面板外或按 Esc 收起
  const close = () => {
    if (ref.current) ref.current.open = false;
    setOpen(false);
  };
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <details
      ref={ref}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      // 焦点在标题或面板内时直接响应 Esc，不依赖上面的监听是否已挂上
      onKeyDown={(event) => {
        if (event.key === 'Escape') close();
      }}
    >
      <summary
        title={t('shell.aboutHint')}
        className="cursor-pointer list-none whitespace-nowrap text-[11px] tracking-wider text-[#c9a962] underline decoration-[#c9a962]/40 underline-offset-2 hover:text-[#f0dba6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#edcc7b] [&::-webkit-details-marker]:hidden"
      >
        {t('shell.about')}
      </summary>
      {/* 面板相对顶栏（header 是 relative）定位：仅展开时才懒加载正文 */}
      {open && (
        <Suspense
          fallback={
            <div className="absolute left-4 top-full z-50 mt-2 w-[min(720px,calc(100vw-2rem))] rounded-xl border border-[#c9a962]/25 bg-[#14110c] p-5 text-xs text-[#b0a78c] shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
              {t('shell.loading')}
            </div>
          }
        >
          <AboutProPanel />
        </Suspense>
      )}
    </details>
  );
}
