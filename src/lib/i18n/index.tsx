// 语言上下文：默认中文，可切英文；选择记在本机（localStorage），并同步 <html lang> 与文档标题。
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { APP_TITLES } from '../../landings/overview';
import { browserLangEnv, createLangController, type LangController } from './controller';
import { DEFAULT_LANG, HTML_LANG, type Lang } from './lang';
import { STRINGS, type StringKey } from './strings';

export interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: StringKey) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children, controller }: { children: ReactNode; controller?: LangController }) {
  const ctrl = useMemo(() => controller ?? createLangController(browserLangEnv(APP_TITLES)), [controller]);
  const [lang, setLangState] = useState<Lang>(() => ctrl.initial);

  // 首次同步 <html lang> / 标题，并处理 ?lang= 深链；之后每次切换再同步一次
  useEffect(() => {
    ctrl.apply(lang);
  }, [ctrl, lang]);

  const setLang = useCallback(
    (next: Lang) => {
      if (next === lang) return;
      ctrl.commit(next);
      setLangState(next);
    },
    [ctrl, lang],
  );

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      setLang,
      t: (key) => STRINGS[lang][key] ?? STRINGS[DEFAULT_LANG][key] ?? key,
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n 必须在 <I18nProvider> 内使用');
  return value;
}

const LANG_OPTIONS: { value: Lang; labelKey: StringKey; titleKey: StringKey }[] = [
  { value: 'zh', labelKey: 'lang.zh', titleKey: 'lang.zhTitle' },
  { value: 'en', labelKey: 'lang.en', titleKey: 'lang.enTitle' },
];

/** 语言切换：分段按钮（中文 / EN），当前语言高亮；放在顶栏主导航区 */
export function LangToggle({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('lang.aria')}
      title={t('lang.note')}
      className={`inline-flex shrink-0 items-center rounded-full border border-[#c9a962]/35 bg-[#17140f]/80 p-0.5 ${className}`}
    >
      {LANG_OPTIONS.map((option) => {
        const active = lang === option.value;
        return (
          <button
            key={option.value}
            type="button"
            lang={HTML_LANG[option.value]}
            title={t(option.titleKey)}
            aria-pressed={active}
            onClick={() => setLang(option.value)}
            className={`min-h-8 min-w-9 rounded-full px-2.5 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#edcc7b] ${
              active
                ? 'bg-gradient-to-b from-[#e3c98a] to-[#b08d48] text-[#1a1408]'
                : 'text-[#b0a78c] hover:text-[#ecdfc0]'
            }`}
          >
            {t(option.labelKey)}
          </button>
        );
      })}
    </div>
  );
}

