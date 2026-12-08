// 「关于专业版」面板：顶栏品牌区的小链接，展开后显示总览落地页的同一份文案（当前语言）。
// 与构建期写进 /pro/ 的总览内容同源（src/landings/content），所以应用内可见、爬虫也可读。
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import type { Lang } from '../lib/i18n/lang';
import { OVERVIEW_PAGE } from '../landings/overview';
import { landingPath } from '../landings/paths';
import type { LandingItem } from '../landings/types';

function Item({ item, lang, ordered }: { item: LandingItem; lang: Lang; ordered: boolean }) {
  const href = item.href ?? (item.slug ? landingPath(item.slug, lang) : null);
  const term = item.term
    ? href
      ? <a href={href} className="font-bold text-[#e3c98a] underline decoration-[#c9a962]/40 underline-offset-2 hover:text-[#f0dba6]">{item.term}</a>
      : <b className="text-[#e3c98a]">{item.term}</b>
    : null;
  const separator = item.term && item.text ? (ordered ? ' — ' : lang === 'zh' ? '：' : ': ') : '';
  return <li>{term}{separator}{item.text}</li>;
}

export function AboutPro() {
  const { lang, t } = useI18n();
  const { content } = OVERVIEW_PAGE[lang];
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
      {/* 面板相对顶栏（header 是 relative）定位：左对齐页面边距、宽度不超过视口，窄屏也不会溢出 */}
      <div className="absolute left-4 top-full z-50 mt-2 w-[min(720px,calc(100vw-2rem))] max-h-[70vh] overflow-y-auto rounded-xl border border-[#c9a962]/25 bg-[#14110c] p-5 text-left text-[13px] leading-relaxed text-[#cfc6a9] shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
        <h2 className="text-base font-bold tracking-wide text-[#ecdfc0]" style={{ fontFamily: '"Songti SC","STSong",serif' }}>{content.h1}</h2>
        <p className="mt-2">{content.lede}</p>
        {content.sections.map((section) => (
          <section key={section.id} className="mt-4">
            <h3 className="text-sm font-bold text-[#ecdfc0]">{section.heading}</h3>
            {section.paragraphs?.map((paragraph, index) => <p key={index} className="mt-1.5">{paragraph}</p>)}
            {section.items?.length ? (
              section.ordered ? (
                <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                  {section.items.map((item, index) => <Item key={index} item={item} lang={lang} ordered />)}
                </ol>
              ) : (
                <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                  {section.items.map((item, index) => <Item key={index} item={item} lang={lang} ordered={false} />)}
                </ul>
              )
            ) : null}
          </section>
        ))}
        <section className="mt-4">
          <h3 className="text-sm font-bold text-[#ecdfc0]">{content.faqHeading}</h3>
          {content.faq.map((item, index) => (
            <div key={index} className="mt-2">
              <p className="font-bold text-[#e3c98a]">{item.q}</p>
              <p className="mt-0.5">{item.a}</p>
            </div>
          ))}
        </section>
        <p className="mt-4 border-t border-[#3a2f1e]/60 pt-3 text-[11px] text-[#8a7d5f]">{content.disclaimer}</p>
      </div>
    </details>
  );
}
