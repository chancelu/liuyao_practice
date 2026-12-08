// 语言解析与持久化：纯函数，不依赖 DOM / React，便于在 node 环境里单测。
// 约定：专业版默认中文（/pro/），英文为可选（/pro/en 与 ?lang=en）；选择记在本机 localStorage。

export type Lang = 'zh' | 'en';

export const LANGS: readonly Lang[] = ['zh', 'en'] as const;

/** 专业版默认语言：中文（与既有界面、e2e 用例一致）。 */
export const DEFAULT_LANG: Lang = 'zh';

/** 本机持久化键（仅存语言，不存任何个人资料）。 */
export const LANG_STORAGE_KEY = 'yarrow-pro-lang';

/** 深链用的查询参数：/pro/?lang=en#qimen。 */
export const LANG_QUERY_KEY = 'lang';

/** <html lang> 取值（同时用于 hreflang）。 */
export const HTML_LANG: Record<Lang, string> = { zh: 'zh-CN', en: 'en' };

/** og:locale 取值。 */
export const OG_LOCALE: Record<Lang, string> = { zh: 'zh_CN', en: 'en_US' };

/** 宽松解析：'en' / 'en-US' → en；'zh' / 'zh-CN' / 'zh-Hans' / 'zh_CN' → zh；其余 null。 */
export function parseLang(value: unknown): Lang | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase().replace(/_/g, '-');
  if (v === 'en' || v.startsWith('en-')) return 'en';
  if (v === 'zh' || v === 'zh-cn' || v === 'zh-hans' || v.startsWith('zh-hans-')) return 'zh';
  return null;
}

/** 从 location.search 里读 ?lang=；没有或非法返回 null。 */
export function langFromSearch(search: string | null | undefined): Lang | null {
  if (!search) return null;
  const query = search.startsWith('?') ? search.slice(1) : search;
  return parseLang(new URLSearchParams(query).get(LANG_QUERY_KEY));
}

/** 去掉 lang 参数后的查询串（保留其余参数）；没有剩余参数时返回空串。 */
export function stripLangQuery(search: string | null | undefined): string {
  if (!search) return '';
  const query = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(query);
  params.delete(LANG_QUERY_KEY);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

/** 初始语言优先级：URL 参数 > 本机已存选择 > 默认中文。 */
export function resolveInitialLang(sources: { query?: string | null; stored?: string | null }): Lang {
  return parseLang(sources.query) ?? parseLang(sources.stored) ?? DEFAULT_LANG;
}

export interface LangStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** 读本机已存语言；存储不可用（隐私模式等）时返回 null，不抛错。 */
export function readStoredLang(storage: LangStorage | null | undefined): Lang | null {
  if (!storage) return null;
  try {
    return parseLang(storage.getItem(LANG_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** 写入本机语言选择；成功返回 true，存储不可用返回 false（不阻断切换）。 */
export function persistLang(storage: LangStorage | null | undefined, lang: Lang): boolean {
  if (!storage) return false;
  try {
    storage.setItem(LANG_STORAGE_KEY, lang);
    return true;
  } catch {
    return false;
  }
}
