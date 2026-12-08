// 「关于专业版」展开后的内容面板（按需懒加载，避免把总览双语文案打进入口包）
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

export function AboutProPanel() {
  const { lang } = useI18n();
  const { content } = OVERVIEW_PAGE[lang];

  return (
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
  );
}
