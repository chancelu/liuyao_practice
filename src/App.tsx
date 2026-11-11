// 玄学教学研习工作流：六爻 / 八字 双模块 —— 墨色鎏金品牌外壳
import { useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { AlmanacApp } from './components/almanac/AlmanacApp';
import { LiuyaoApp } from './components/liuyao/LiuyaoApp';
import { BaziApp } from './components/bazi/BaziApp';
import { QimenApp } from './components/qimen/QimenApp';
import { MeihuaApp } from './components/meihua/MeihuaApp';
import { TutorSettings } from './components/SettingsKey';

const TABS = [
  { id: 'liuyao', label: '六爻', sub: '纳甲四卷', desc: '京房纳甲 · 以钱代蓍' },
  { id: 'bazi', label: '八字', sub: '子平典籍', desc: '四柱十神 · 旺衰格局' },
  { id: 'qimen', label: '奇门', sub: '转盘遁甲', desc: '九宫三奇 · 值符值使' },
  { id: 'meihua', label: '梅花', sub: '先天易数', desc: '体用生克 · 万物类象' },
  { id: 'almanac', label: '每日黄历', sub: '今日详历', desc: '北京时间 · 每日更新' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const SERIF = '"Songti SC","STSong","SimSun",serif';

/** 太极品牌徽记：鎏金太极 + 轨道环 */
function BrandMark() {
  return (
    <span className="relative flex items-center justify-center w-12 h-12 shrink-0">
      {/* 虚线轨道环 */}
      <svg viewBox="0 0 48 48" className="absolute inset-0 w-12 h-12 animate-[spin_40s_linear_infinite]">
        <circle cx="24" cy="24" r="22.5" fill="none" stroke="#c9a962" strokeOpacity="0.35" strokeWidth="0.7" strokeDasharray="2 3.5" />
        <circle cx="24" cy="1.5" r="1.2" fill="#e3c98a" />
      </svg>
      {/* 太极 */}
      <svg viewBox="0 0 36 36" className="w-7 h-7 drop-shadow-[0_0_10px_rgba(201,169,98,0.45)]">
        <circle cx="18" cy="18" r="16" fill="none" stroke="#c9a962" strokeWidth="1.1" />
        <path d="M18 2 a16 16 0 0 1 0 32 a8 8 0 0 1 0-16 a8 8 0 0 0 0-16z" fill="#c9a962" />
        <circle cx="18" cy="10" r="2.3" fill="#0f0d09" />
        <circle cx="18" cy="26" r="2.3" fill="#c9a962" />
      </svg>
    </span>
  );
}

/** 装饰分隔：细线 + 菱形 */
function Ornament({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[#c9a962]/50 ${className}`} aria-hidden>
      <span className="block w-10 h-px bg-gradient-to-r from-transparent to-[#c9a962]/60" />
      <span className="text-[8px]">✦</span>
      <span className="block w-10 h-px bg-gradient-to-l from-transparent to-[#c9a962]/60" />
    </span>
  );
}

function tabFromHash(): TabId {
  return TABS.find(item => `#${item.id}` === location.hash)?.id ?? 'liuyao';
}

export default function App() {
  const [tab, setTabRaw] = useState<TabId>(tabFromHash);
  const setTab = (t: TabId) => { setTabRaw(t); window.location.assign(`#${t}`); };
  useEffect(() => {
    const sync = () => setTabRaw(tabFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % TABS.length
      : event.key === 'ArrowLeft' ? (index + TABS.length - 1) % TABS.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    setTab(TABS[next].id);
    document.getElementById(`pro-tab-${TABS[next].id}`)?.focus();
  };

  return (
    <div className="min-h-screen lg:h-screen lg:flex lg:flex-col text-[#e8e1cd]" style={{ fontFamily: '"PingFang SC","Songti SC",serif' }}>
      {/* 顶栏 */}
      <header className="relative border-b border-[#c9a962]/15 bg-[#0f0d09]/80 backdrop-blur-md shrink-0">
        {/* 顶部极细鎏金线 */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#c9a962]/50 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-4">
          {/* 品牌 */}
          <div className="flex items-center gap-3.5">
            <BrandMark />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[17px] font-bold tracking-[0.1em] text-[#ecdfc0] sm:text-xl sm:tracking-[0.28em] md:text-[22px]"
                  style={{ fontFamily: SERIF, textShadow: '0 0 28px rgba(201,169,98,0.35)' }}>
                  玄学教学研习工作流
                </h1>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[9px] tracking-[0.42em] text-[#8a7d5f] uppercase" style={{ fontFamily: 'Georgia,serif' }}>
                  Divination Study Atelier
                </span>
                <Ornament />
              </div>
            </div>
          </div>

          {/* Tab 切换 + 设置 */}
          <div className="flex w-full min-w-0 items-center gap-2 xl:w-auto">
            <div role="tablist" aria-label="专业版功能" className="grid min-w-0 flex-1 grid-cols-5 gap-0.5 rounded-2xl border border-[#c9a962]/25 bg-[#17140f]/80 p-1 sm:flex xl:rounded-full">
              {TABS.map((t, index) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    id={`pro-tab-${t.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`pro-panel-${t.id}`}
                    tabIndex={active ? 0 : -1}
                    onKeyDown={event => onTabKeyDown(event, index)}
                    onClick={() => setTab(t.id)}
                    className={`min-h-11 min-w-0 shrink-0 rounded-full px-1 py-2 transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#edcc7b] sm:px-4 ${
                      active
                        ? 'bg-gradient-to-b from-[#e3c98a] to-[#b08d48] text-[#1a1408] shadow-[0_2px_18px_rgba(201,169,98,0.4)]'
                        : 'text-[#b0a78c] hover:text-[#ecdfc0]'
                    }`}
                  >
                    <span className="flex items-baseline justify-center gap-1.5 whitespace-nowrap">
                      <span className="text-xs font-bold sm:text-sm sm:tracking-[0.2em]" style={{ fontFamily: SERIF }}>{t.label}</span>
                      <span className={`hidden text-[10px] tracking-wider sm:inline ${active ? 'text-[#4a3a16]' : 'text-[#a69a7d]'}`}>{t.sub}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <TutorSettings />
          </div>
        </div>
      </header>

      {/* Existing tools stay mounted: changing tabs never clears study inputs. */}
      <div id="pro-panel-liuyao" role="tabpanel" aria-labelledby="pro-tab-liuyao" hidden={tab !== 'liuyao'} className={tab === 'liuyao' ? 'contents' : 'hidden'}><LiuyaoApp /></div>
      <div id="pro-panel-bazi" role="tabpanel" aria-labelledby="pro-tab-bazi" hidden={tab !== 'bazi'} className={tab === 'bazi' ? 'contents' : 'hidden'}><BaziApp /></div>
      <div id="pro-panel-qimen" role="tabpanel" aria-labelledby="pro-tab-qimen" hidden={tab !== 'qimen'} className={tab === 'qimen' ? 'contents' : 'hidden'}><QimenApp /></div>
      <div id="pro-panel-meihua" role="tabpanel" aria-labelledby="pro-tab-meihua" hidden={tab !== 'meihua'} className={tab === 'meihua' ? 'contents' : 'hidden'}><MeihuaApp /></div>
      <div id="pro-panel-almanac" role="tabpanel" aria-labelledby="pro-tab-almanac" hidden={tab !== 'almanac'} className={tab === 'almanac' ? 'contents' : 'hidden'}><AlmanacApp active={tab === 'almanac'} /></div>
    </div>
  );
}
