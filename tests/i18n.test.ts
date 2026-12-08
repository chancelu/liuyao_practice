// 语言切换测试：初始解析、持久化、<html lang> / 标题同步、URL 参数清理、字典完整性、切换按钮渲染。
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LANG,
  HTML_LANG,
  LANG_STORAGE_KEY,
  langFromSearch,
  parseLang,
  persistLang,
  readStoredLang,
  resolveInitialLang,
  stripLangQuery,
  type Lang,
  type LangStorage,
} from '../src/lib/i18n/lang';
import {
  applyLangToDocument,
  createLangController,
  type DocumentLike,
  type HistoryLike,
} from '../src/lib/i18n/controller';
import { STRINGS, fmt, type StringKey } from '../src/lib/i18n/strings';
import { I18nProvider, LangToggle } from '../src/lib/i18n';
import { APP_TITLES } from '../src/landings/overview';
import { MODULE_SLUGS } from '../src/landings/paths';

function memoryStorage(initial: Record<string, string> = {}): LangStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

function throwingStorage(): LangStorage {
  return {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
}

function fakeDoc(): DocumentLike {
  return { documentElement: { lang: 'zh-CN' }, title: '' };
}

function fakeHistory(): HistoryLike & { urls: string[] } {
  const urls: string[] = [];
  return { urls, replaceState: (_data, _unused, url) => urls.push(url) };
}

const renderToggle = (controller: ReturnType<typeof createLangController>): string =>
  renderToStaticMarkup(createElement(I18nProvider, { controller }, createElement(LangToggle)));

describe('language parsing', () => {
  it('defaults to Chinese', () => {
    expect(DEFAULT_LANG).toBe('zh');
    expect(resolveInitialLang({})).toBe('zh');
    expect(resolveInitialLang({ query: null, stored: null })).toBe('zh');
    expect(resolveInitialLang({ query: 'fr', stored: 'de' })).toBe('zh');
  });

  it('accepts the usual spellings and rejects everything else', () => {
    expect(parseLang('en')).toBe('en');
    expect(parseLang('EN-US')).toBe('en');
    expect(parseLang('zh')).toBe('zh');
    expect(parseLang('zh-CN')).toBe('zh');
    expect(parseLang('zh_CN')).toBe('zh');
    expect(parseLang('zh-Hans')).toBe('zh');
    expect(parseLang('zh-TW')).toBeNull();
    expect(parseLang('fr')).toBeNull();
    expect(parseLang('')).toBeNull();
    expect(parseLang(undefined)).toBeNull();
    expect(parseLang(42)).toBeNull();
  });

  it('reads and strips the ?lang= deep-link parameter', () => {
    expect(langFromSearch('?lang=en')).toBe('en');
    expect(langFromSearch('lang=zh')).toBe('zh');
    expect(langFromSearch('?a=1&lang=en&b=2')).toBe('en');
    expect(langFromSearch('?lang=fr')).toBeNull();
    expect(langFromSearch('')).toBeNull();
    expect(langFromSearch(undefined)).toBeNull();
    expect(stripLangQuery('?lang=en')).toBe('');
    expect(stripLangQuery('?lang=en&x=1')).toBe('?x=1');
    expect(stripLangQuery('?x=1&lang=zh&y=2')).toBe('?x=1&y=2');
    expect(stripLangQuery('')).toBe('');
  });

  it('prefers the URL parameter over the stored choice', () => {
    expect(resolveInitialLang({ query: 'en', stored: 'zh' })).toBe('en');
    expect(resolveInitialLang({ query: 'zh', stored: 'en' })).toBe('zh');
    expect(resolveInitialLang({ stored: 'en' })).toBe('en');
  });
});

describe('persistence', () => {
  it('stores the choice under a stable key', () => {
    const storage = memoryStorage();
    expect(readStoredLang(storage)).toBeNull();
    expect(persistLang(storage, 'en')).toBe(true);
    expect(storage.data[LANG_STORAGE_KEY]).toBe('en');
    expect(readStoredLang(storage)).toBe('en');
  });

  it('survives storage that throws or is missing', () => {
    expect(readStoredLang(throwingStorage())).toBeNull();
    expect(persistLang(throwingStorage(), 'en')).toBe(false);
    expect(readStoredLang(null)).toBeNull();
    expect(persistLang(undefined, 'zh')).toBe(false);
  });
});

describe('document sync', () => {
  it('sets <html lang> and the document title for each language', () => {
    const doc = fakeDoc();
    applyLangToDocument(doc, 'en', APP_TITLES);
    expect(doc.documentElement.lang).toBe('en');
    expect(doc.title).toBe(APP_TITLES.en);
    applyLangToDocument(doc, 'zh', APP_TITLES);
    expect(doc.documentElement.lang).toBe('zh-CN');
    expect(doc.title).toBe(APP_TITLES.zh);
    expect(HTML_LANG).toEqual({ zh: 'zh-CN', en: 'en' });
    expect(() => applyLangToDocument(null, 'en', APP_TITLES)).not.toThrow();
  });
});

describe('controller', () => {
  it('starts in Chinese and switches on commit', () => {
    const storage = memoryStorage();
    const doc = fakeDoc();
    const controller = createLangController({ storage, doc, titles: APP_TITLES });
    expect(controller.initial).toBe('zh');
    controller.apply(controller.initial);
    expect(doc.documentElement.lang).toBe('zh-CN');
    expect(storage.data).toEqual({});

    controller.commit('en');
    expect(storage.data[LANG_STORAGE_KEY]).toBe('en');
    expect(doc.documentElement.lang).toBe('en');
    expect(doc.title).toBe(APP_TITLES.en);

    // 重新进入（模拟刷新）：读取本机选择
    const again = createLangController({ storage, doc, titles: APP_TITLES });
    expect(again.initial).toBe('en');
  });

  it('honours ?lang=en, remembers it and cleans the URL while keeping the hash route', () => {
    const storage = memoryStorage();
    const doc = fakeDoc();
    const history = fakeHistory();
    const controller = createLangController({
      search: '?lang=en&utm=x',
      pathname: '/pro/',
      hash: '#qimen',
      storage,
      doc,
      history,
      titles: APP_TITLES,
    });
    expect(controller.initial).toBe('en');
    controller.apply(controller.initial);
    expect(storage.data[LANG_STORAGE_KEY]).toBe('en');
    expect(history.urls).toEqual(['/pro/?utm=x#qimen']);
    expect(doc.documentElement.lang).toBe('en');

    // 之后再切回中文：URL 参数不会把选择改回去
    controller.commit('zh');
    controller.apply('zh');
    expect(storage.data[LANG_STORAGE_KEY]).toBe('zh');
    expect(history.urls).toEqual(['/pro/?utm=x#qimen']);
  });

  it('works without storage, document or history', () => {
    const controller = createLangController({ titles: APP_TITLES });
    expect(controller.initial).toBe('zh');
    expect(() => controller.apply('zh')).not.toThrow();
    expect(() => controller.commit('en')).not.toThrow();
  });

  it('ignores a history that throws', () => {
    const controller = createLangController({
      search: '?lang=en',
      pathname: '/pro/',
      history: {
        replaceState: () => {
          throw new Error('SecurityError');
        },
      },
      titles: APP_TITLES,
    });
    expect(() => controller.apply('en')).not.toThrow();
  });
});

describe('dictionary', () => {
  it('has the same non-empty keys in both languages', () => {
    const zhKeys = Object.keys(STRINGS.zh).sort();
    const enKeys = Object.keys(STRINGS.en).sort();
    expect(enKeys).toEqual(zhKeys);
    for (const key of zhKeys) {
      expect(STRINGS.zh[key as StringKey].trim().length).toBeGreaterThan(0);
      expect(STRINGS.en[key as StringKey].trim().length).toBeGreaterThan(0);
    }
  });

  it('translates every module tab and heading', () => {
    for (const slug of MODULE_SLUGS) {
      for (const field of ['label', 'sub', 'desc'] as const) {
        const key = `tab.${slug}.${field}` as StringKey;
        expect(STRINGS.zh[key]).toBeTruthy();
        expect(STRINGS.en[key]).toBeTruthy();
      }
      expect(STRINGS.en[`tab.${slug}.label` as StringKey]).not.toBe(STRINGS.zh[`tab.${slug}.label` as StringKey]);
    }
    for (const key of ['shell.title', 'liuyao.workflow', 'bazi.workflow', 'qimen.workflow', 'meihua.workflow', 'almanac.title'] as StringKey[]) {
      expect(STRINGS.en[key]).not.toBe(STRINGS.zh[key]);
    }
    expect(STRINGS.zh['tab.almanac.label']).toBe('每日黄历');
  });

  it('keeps the default Chinese copy of the shell unchanged', () => {
    expect(STRINGS.zh['shell.title']).toBe('玄学教学研习工作流');
    expect(STRINGS.zh['shell.tabsAria']).toBe('专业版功能');
    expect(STRINGS.zh['liuyao.workflow']).toBe('九步研习工作流');
  });

  it('fills template placeholders', () => {
    expect(fmt('已校准 {time}', { time: '09:30' })).toBe('已校准 09:30');
    expect(fmt('用神 {x}爻', { x: '妻财' })).toBe('用神 妻财爻');
    expect(fmt('keep {unknown}', {})).toBe('keep {unknown}');
  });
});

describe('language toggle', () => {
  const controllerFor = () => createLangController({ storage: memoryStorage(), doc: fakeDoc(), titles: APP_TITLES });
  const withInitial = (lang: Lang) => ({ ...controllerFor(), initial: lang });

  it('renders both options and marks Chinese as pressed by default', () => {
    const html = renderToggle(controllerFor('zh'));
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="界面语言"');
    expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>中文<\/button>/);
    expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>EN<\/button>/);
    expect(html).toContain('lang="en"');
  });

  it('marks English as pressed when the app starts in English', () => {
    const html = renderToggle(withInitial('en'));
    expect(html).toContain('aria-label="Interface language"');
    expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>中文<\/button>/);
    expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>EN<\/button>/);
  });
});
