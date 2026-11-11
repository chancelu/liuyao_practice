import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getChineseAlmanac, getShanghaiClock } from '../../lib/almanac';
import type { ChineseAlmanac } from '../../lib/almanac';
import { watchAlmanacClock } from './refresh';
import './almanac.css';

const pad = (value: number) => String(value).padStart(2, '0');

function readCalendar(now: Date) {
  try { return { data: getChineseAlmanac(now), now, error: '' }; }
  catch { return { data: null, now, error: '黄历暂时无法计算，请刷新重试，并检查设备日期与时间。' }; }
}

function Terms({ items, avoid = false }: { items: string[]; avoid?: boolean }) {
  return <div className={`almanac-terms ${avoid ? 'almanac-terms-avoid' : ''}`}>
    {items.length ? items.map((item, index) => <span className="almanac-term" key={`${item}-${index}`}>{item}</span>) : <span className="almanac-explanation">历表未列</span>}
  </div>;
}

function Fact({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return <div className="almanac-fact"><dt>{label}</dt><dd>{children}{note ? <small>{note}</small> : null}</dd></div>;
}

function Heading({ title, note }: { title: string; note?: string }) {
  return <div className="almanac-section-head"><h3>{title}</h3>{note ? <p>{note}</p> : null}</div>;
}

function CalendarContent({ data, now }: { data: ChineseAlmanac; now: Date }) {
  const clock = getShanghaiClock(now);
  const minute = clock.hour * 60 + clock.minute;
  const festivals = [...new Set([...data.festivals.solar, ...data.festivals.lunar, ...data.festivals.other])];
  const directions = [
    ['财神', data.directions.wealth], ['喜神', data.directions.joy], ['福神', data.directions.fortune],
    ['阳贵神', data.directions.yangNoble], ['阴贵神', data.directions.yinNoble],
  ] as const;

  return <>
    <section className="almanac-date-card" aria-label="今日日期与干支">
      <div>
        <p className="almanac-date-label">公历 · {data.solar.weekdayText}</p>
        <time data-almanac-date dateTime={data.dateKey}>{data.dateKey}</time>
        <p className="almanac-lunar-date">农历 {data.lunar.monthText}月{data.lunar.dayText} · {data.lunar.zodiac}年</p>
        <p className="almanac-holiday">{data.lunar.yearText}年 · {data.lunar.season} · 月相：{data.lunar.moonPhase || '历表未列'}</p>
        {festivals.length > 0 ? <p className="almanac-holiday">节日：{festivals.join(' · ')}</p> : null}
      </div>
      <dl className="almanac-pillars">
        {(['year', 'month', 'day'] as const).map((key, index) => <div className="almanac-pillar" key={key}>
          <dt>{['年干支', '月干支', '日干支'][index]}</dt><dd>{data.ganzhi[key]}</dd><small>{data.nayin[key]}</small>
        </div>)}
      </dl>
    </section>
    <div className="almanac-summary">
      <span><b>{data.duty.name}</b> · {data.duty.type}日 · 传统记为{data.duty.luck}</span>
      <span>建除 <b>{data.officer}日</b></span>
      <span>冲 <b>{data.clash.description}</b> · 煞{data.clash.sha}</span>
      <span>今日节气 <b>{data.solarTerms.today || '无交节'}</b></span>
    </div>

    <section className="almanac-section" style={{ marginTop: 0 }} aria-label="今日宜忌">
      <Heading title="今日宜忌" note="保留历表全部条目，不按个人出生信息推断吉凶。" />
      <div className="almanac-two-col">
        <article className="almanac-box" data-daily-yi>
          <div className="almanac-box-title"><b className="almanac-seal" aria-hidden>宜</b><h4>今日所宜</h4><span>{data.yi.length} 项</span></div>
          <Terms items={data.yi} />
          <p className="almanac-explanation">传统历表列为可参考的事项，并非做了就会顺利的保证。</p>
        </article>
        <article className="almanac-box" data-daily-ji>
          <div className="almanac-box-title"><b className="almanac-seal almanac-seal-avoid" aria-hidden>忌</b><h4>今日所忌</h4><span>{data.ji.length} 项</span></div>
          <Terms items={data.ji} avoid />
          <p className="almanac-explanation">传统历表提醒留意的事项，不代表现实中的禁令或必然风险。</p>
        </article>
      </div>
    </section>

    <section className="almanac-section" aria-label="历法与神煞">
      <Heading title="历法与神煞" note="术语按历表原意列示；不同历书和流派可能存在差异。" />
      <dl className="almanac-facts">
        <Fact label="值日神 / 黄黑道" note="值日十二神与建除十二值星是两套不同指标。">{data.duty.name} · {data.duty.type} · {data.duty.luck}</Fact>
        <Fact label="建除十二值星" note="以建、除、满、平等十二值星轮值作民俗参考。">{data.officer}日</Fact>
        <Fact label="二十八星宿" note={`${data.mansion.palace}方${data.mansion.guardian} · 传统记为${data.mansion.luck}`}>{data.mansion.name}{data.mansion.element}{data.mansion.animal}</Fact>
        <Fact label="日冲生肖 / 煞方" note="冲煞是传统地支关系，不据此判断某生肖的人今日运势。">冲{data.clash.description} · 煞{data.clash.sha}</Fact>
        <Fact label="日胎神占方" note="传统民俗方位用语，不是孕产或健康建议。">{data.fetalGod.day || '历表未列'}</Fact>
        <Fact label="月胎神占方" note={data.lunar.isLeapMonth ? '闰月未列月胎神，不作推补。' : undefined}>{data.fetalGod.month || '历表未列'}</Fact>
      </dl>
      <div className="almanac-two-col" style={{ marginTop: 18 }}>
        <article className="almanac-box"><div className="almanac-box-title"><h4>吉神宜趋</h4></div><Terms items={data.auspiciousGods} /></article>
        <article className="almanac-box"><div className="almanac-box-title"><h4>凶煞宜忌</h4></div><Terms items={data.inauspiciousGods} avoid /></article>
      </div>
      <article className="almanac-box" style={{ marginTop: 18 }}>
        <div className="almanac-box-title"><h4>彭祖百忌</h4></div>
        <p style={{ fontSize: 16, lineHeight: 2, color: '#e5d3a8' }}>{data.pengzu.gan}<br />{data.pengzu.zhi}</p>
        <p className="almanac-explanation">保留传统口诀，仅供民俗文化阅读；其中涉及健康、饮食或医药的表述，不作为医学依据。</p>
      </article>
    </section>

    <section className="almanac-section" aria-label="吉神方位">
      <Heading title="吉神方位" note="日级参考方位，不等同于现场风水勘测，也不承诺财富或人际效果。" />
      <dl className="almanac-directions">
        {directions.map(([label, direction]) => <Fact key={label} label={label} note={`${direction.gua}位`}>{direction.direction}</Fact>)}
      </dl>
    </section>

    <section className="almanac-section" aria-label="节气与节日">
      <Heading title="节气与节日" note="交节时刻为北京时间；前后节气随当前时刻校准。" />
      <div className="almanac-solar-terms">
        <article className="almanac-box"><p className="almanac-date-label" style={{ color: '#b9ad94' }}>上一节气</p><h4>{data.solarTerms.previous?.name || '历表未列'}</h4><p className="almanac-term-date">{data.solarTerms.previous?.dateKey}<br />{data.solarTerms.previous?.time}</p></article>
        <article className="almanac-box"><p className="almanac-date-label" style={{ color: '#b9ad94' }}>今日交节 / 节日</p><h4>{data.solarTerms.today || '今日无交节'}</h4><p className="almanac-explanation">{festivals.length ? festivals.join(' · ') : '今日历表未列节日。'}</p><p className="almanac-explanation">每日宜忌按整日历表列示，不会在交节瞬间改成个人命盘判断。</p></article>
        <article className="almanac-box"><p className="almanac-date-label" style={{ color: '#b9ad94' }}>下一节气</p><h4>{data.solarTerms.next?.name || '历表未列'}</h4><p className="almanac-term-date">{data.solarTerms.next?.dateKey}<br />{data.solarTerms.next?.time}</p></article>
      </div>
    </section>

    <section className="almanac-section" aria-label="十二时辰">
      <Heading title="十二时辰" note="北京时间，子时分早晚，共十三个分段；所有时宜、时忌完整列出。" />
      <p className="almanac-explanation" style={{ margin: '0 0 16px' }}>日历在 00:00 换日；时辰算法在 23:00 进入晚子，因此早子和晚子的干支、值神与宜忌可能不同。“当前”标记每分钟校准。</p>
      <div className="almanac-hours">
        {data.hours.map(hour => {
          const current = clock.dateKey === data.dateKey && minute >= hour.startMinute && minute <= hour.endMinute;
          return <article key={hour.id} data-hour-segment={hour.start} data-hour-current={current ? 'true' : 'false'} className={`almanac-hour ${current ? 'almanac-hour-current' : ''}`}>
            <header><div><h4>{hour.label} · {hour.ganZhi}{current ? <span className="almanac-current-tag">当前</span> : null}</h4><p>{hour.start}–{hour.end}</p></div><span className={`almanac-luck ${hour.duty.luck === '凶' ? 'almanac-luck-unfavorable' : ''}`}>{hour.duty.luck}</span></header>
            <div className="almanac-hour-body">
              <p className="almanac-hour-facts">{hour.duty.name} · {hour.duty.type} · {hour.nayin}<br />冲{hour.clash.description} · 煞{hour.clash.sha}</p>
              <dl><div className="almanac-hour-line"><dt>宜</dt><dd>{hour.yi.length ? hour.yi.join(' · ') : '历表未列'}</dd></div><div className="almanac-hour-line almanac-hour-line-avoid"><dt>忌</dt><dd>{hour.ji.length ? hour.ji.join(' · ') : '历表未列'}</dd></div></dl>
              <p className="almanac-explanation">财神 {hour.directions.wealth.direction} · 喜神 {hour.directions.joy.direction}</p>
            </div>
          </article>;
        })}
      </div>
    </section>

    <section className="almanac-section" aria-label="黄历怎么读">
      <Heading title="黄历怎么读" note="先看具体事项，再看传统用语；不要把一个“吉”字当作所有事情都适合。" />
      <dl className="almanac-knowledge">
        <div><dt>宜忌为什么不能只看吉日？</dt><dd>值日神、建除、星宿与事项宜忌是不同的传统分类，同一天可能出现某项“宜”与其他指标记“凶”。本页分别呈现，不把它们合成万能分数。</dd></div>
        <div><dt>“无”“诸事不宜”“馀事勿取”怎么理解？</dt><dd>这些是历书原词，按原样保留。“无”表示该栏无列项；“馀事勿取”指传统历表不建议另取其他大事，不能据此理解为日常生活都要停止。</dd></div>
        <div><dt>冲煞与方位适用于谁？</dt><dd>这里是当天共同的历法信息，不含你的出生资料，也不自动做生肖运势或居住环境判断。婚嫁、出行、医疗、投资等重要安排，应先考虑实际条件和专业意见。</dd></div>
        <div><dt>常见宜忌词语</dt><dd>嫁娶指婚礼婚俗；订盟、纳采指传统婚约礼节；出行指远行；交易、立券指传统买卖与契约；修造、动土涉及营建；入宅、移徙指迁入或搬迁。不同事项不应随意互相替换。</dd></div>
      </dl>
    </section>
    <footer className="almanac-notes">
      <p>传统历法与民俗文化参考，非科学预测，不是个人运势或结果保证。涉及健康、孕产、财务、法律与重大决策，请以现实条件及专业意见为准。</p>
      <p>算法项目：<a href="https://github.com/6tail/lunar-javascript" target="_blank" rel="noreferrer" style={{ color: '#e3c57c', textDecoration: 'underline', textUnderlineOffset: 3 }}>lunar-javascript</a> · 版本锁定 1.7.7。</p>
      <details><summary>数据来源与历法约定</summary><ul>
        <li>历法数据：lunar-javascript 1.7.7，本地算法计算。无模型生成、无收费接口，不保存个人资料。</li>
        <li>{data.meta.convention}</li>
        <li>统一使用北京时间（Asia/Shanghai）。年干支按农历年，月干支按交“节”日期，日历按民用午夜切日；时辰保留早子、晚子两个分段。福神采用历表第二派规则，其他历书可能不同。</li>
        <li>每日前台自动切日，后台休眠后恢复补更；无需每日重新部署。这是页面定时计算，不是服务器后台推送。设备时钟错误会影响日期，请保持系统时间准确。</li>
      </ul></details>
    </footer>
  </>;
}

export function AlmanacApp({ active }: { active: boolean }) {
  const [state, setState] = useState(() => readCalendar(new Date()));
  const refresh = useCallback((now: Date) => {
    const next = readCalendar(now);
    setState(previous => next.data ? next : { ...previous, error: next.error });
  }, []);
  useEffect(() => watchAlmanacClock(refresh, active), [refresh, active]);
  const clock = state.data ? getShanghaiClock(state.now) : null;

  return <main className="almanac-page" aria-label="每日黄历" lang="zh-CN">
    <div className="almanac-wrap">
      <div className="almanac-heading"><div><p className="almanac-eyebrow">一日一览 · 传统历法</p><h2>每日黄历</h2><p className="almanac-intro">看看今日的时令、宜忌与时辰。完整中文详历，按北京时间每日更新；留作安排生活时的一份民俗参考。</p></div>
        <div className="almanac-update"><span>北京时间 · 每日 00:00 切日</span><span role="status">{clock && !state.error ? `已校准 ${pad(clock.hour)}:${pad(clock.minute)}` : '校准未完成'}</span><button type="button" onClick={() => refresh(new Date())}>重新校准</button></div>
      </div>
      {state.error ? <p role="alert" className="almanac-error">{state.error}{state.data ? ` 当前保留 ${state.data.dateKey} 的内容，未标作最新结果。` : ''}</p> : null}
      {state.data ? <CalendarContent data={state.data} now={state.now} /> : null}
    </div>
  </main>;
}
