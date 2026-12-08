// 语言控制器：把「初始解析 / 持久化 / 同步 <html lang> 与标题 / 清理 URL 参数」收在一处。
// 环境通过参数注入，浏览器里传 window 的对应对象，测试里传假对象。
import {
  HTML_LANG,
  langFromSearch,
  persistLang,
  readStoredLang,
  resolveInitialLang,
  stripLangQuery,
  type Lang,
  type LangStorage,
} from './lang';

export interface DocumentLike {
  documentElement: { lang: string };
  title: string;
}

export interface HistoryLike {
  replaceState(data: unknown, unused: string, url: string): void;
}

export interface LangEnv {
  /** location.search */
  search?: string;
  /** location.pathname */
  pathname?: string;
  /** location.hash（必须原样保留：专业版用 hash 路由） */
  hash?: string;
  storage?: LangStorage | null;
  doc?: DocumentLike | null;
  history?: HistoryLike | null;
  /** 两种语言下的文档标题（应用外壳用） */
  titles: Record<Lang, string>;
}

export interface LangController {
  /** 首次渲染应使用的语言 */
  readonly initial: Lang;
  /** 把语言同步到 <html lang> 与 document.title；首次调用时顺带清掉 URL 里的 ?lang= */
  apply(lang: Lang): void;
  /** 用户切换：持久化 + 同步文档 */
  commit(lang: Lang): void;
}

/** 同步 <html lang> 与标题；只在值变化时写 DOM，避免无谓改动。 */
export function applyLangToDocument(doc: DocumentLike | null | undefined, lang: Lang, titles: Record<Lang, string>): void {
  if (!doc) return;
  const htmlLang = HTML_LANG[lang];
  if (doc.documentElement.lang !== htmlLang) doc.documentElement.lang = htmlLang;
  const title = titles[lang];
  if (title && doc.title !== title) doc.title = title;
}

export function createLangController(env: LangEnv): LangController {
  const fromQuery = langFromSearch(env.search);
  const initial = resolveInitialLang({ query: fromQuery, stored: readStoredLang(env.storage) });
  let bootstrapped = false;

  /** 首次同步时：把深链里显式指定的语言记进本机，并清掉 URL 里的 ?lang=（保留 hash）。 */
  const bootstrap = () => {
    if (bootstrapped) return;
    bootstrapped = true;
    if (!fromQuery) return;
    persistLang(env.storage, fromQuery);
    if (!env.history) return;
    const search = stripLangQuery(env.search);
    try {
      env.history.replaceState(null, '', `${env.pathname ?? ''}${search}${env.hash ?? ''}`);
    } catch {
      /* replaceState 在个别环境（沙盒 iframe）会抛错，忽略即可 */
    }
  };

  return {
    initial,
    apply(lang) {
      applyLangToDocument(env.doc, lang, env.titles);
      bootstrap();
    },
    commit(lang) {
      persistLang(env.storage, lang);
      applyLangToDocument(env.doc, lang, env.titles);
      bootstrap();
    },
  };
}

/** 浏览器环境：读 location / localStorage / document / history；SSR 或无 window 时返回空环境。 */
export function browserLangEnv(titles: Record<Lang, string>): LangEnv {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { titles };
  }
  let storage: LangStorage | null = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }
  return {
    search: window.location.search,
    pathname: window.location.pathname,
    hash: window.location.hash,
    storage,
    doc: document,
    history: window.history,
    titles,
  };
}
