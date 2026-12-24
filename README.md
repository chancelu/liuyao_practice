# 玄学教学研习工作流

一个面向零基础学习者的传统术数教学工具：**六爻**（京房纳甲）与**八字**（子平法）双模块。
不只是排盘——每一步都讲透「怎么推、为什么这么推、出自哪本典籍」，并接入 **DeepSeek V4.1 Flash（`deepseek-flash`）** 大模型做逐步答疑与完整解读。
界面为暗夜金调设计；两模块均支持**出生地真太阳时校正**（省/市选择 → 经度修正 + 均时差）。

## 功能总览

### 🔮 六爻 · 课程四卷

以六爻课程卷一~卷四（易理 / 卦理 / 装卦 / 用神）为教材依据：

- **完整排盘引擎**：纳甲装卦、六亲六神、世应卦身、旬空、月破日破暗动、化进化退、回头生克、伏神、互卦、反伏吟
- **九步研习工作流**：起卦成象 → 定时定局 → 定宫安世应 → 纳甲装卦 → 配六亲六神 → 查动静参数 → 取用神 → 旺衰生克 → 综合断卦。每步含「推演过程 / 规则歌诀 / 课程出处」三块教学内容
- **具体问题驱动**：输入所问何事，AI 助教自动归类测事类别、定用神（可手动校正）
- **教学卦例库**：课程原例与典型格局，一键载入研习
- **AI 完整断卦**：结论 / 断卦过程 / 应期 / 决策建议 / 化解趋避 / 给小白的话
- **必背歌诀速查**：卷一/卷三/卷四核心歌诀

### 🏛️ 八字 · 子平典籍

以八部典籍为解读依据：《四柱预测学》《千里命稿》《渊海子平》《子平真诠》《滴天髓》《穷通宝鉴》《三命通会》《神峰通考》：

- **完整排盘**：四柱、十神、藏干、地势（日主十二长生）、自坐、纳音、旬空、胎元
- **神煞 20 种**：天乙/太极/天德/月德贵人、文昌、禄神、金舆、天医、羊刃、桃花、红艳、红鸾、天喜、驿马、华盖、将星、劫煞、亡神、孤辰、寡宿、十灵日、魁罡、阴阳差错日
- **三因子旺衰模型**：得令 50（月令司令权重最大）+ 得地 30（通根分级：禄刃 > 墓库 > 余气）+ 得势 20（天干印比帮扶），逐项明细打分，输出从强/偏强/中和/偏弱/从弱五级
- **大运**：阳男阴女顺行 / 阴男阳女逆行，三天折一年起运，八步运含起止年龄与吉凶基调
- **十三步研习工作流**：日主定性 → 月令环境 → 强弱判断 → 取用神（扶抑/调候/通关/顺势四通道）→ 用神质检（有吗/有根吗/受伤吗）→ 定格局（月令透干取格）→ 十神读人 → 刑冲合害 → 神煞标注 → 排大运 → 大运分析 → 流年应期（七大触发机制）→ 流月细化，附领域速查表、互洽清单与歌诀
- **AI 命理解读**：命盘总览 / 性格天赋 / 格局用神 / 过去关键大运流年回顾验证 / 未来走势预测 / 建议趋避

### 🤖 DeepSeek 助教（双模块通用）

- 每一步工作流卡片内可**针对该步提问**（助教知道当前卦局/命盘的全部数据）
- 右下角全局面板自由提问，回复支持 Markdown 渲染
- **密钥安全**：API Key 仅在界面中手动填入，存浏览器 localStorage，随请求头发给服务端代理，不落任何文件、不进代码仓库；站长也可在服务器环境变量配置 `DEEPSEEK_API_KEY` 作为全站兜底

## 快速开始

```bash
npm install
npm run dev        # 打开终端提示的本地地址
```

打开页面 → 点右下角「问助教」→ 在面板顶部填入你的 DeepSeek API Key（[platform.deepseek.com](https://platform.deepseek.com)获取）→ 保存即可。
本地开发时也可以在项目根目录建 `.env.local` 写入 `DEEPSEEK_API_KEY=sk-...`（已在 .gitignore），开发代理会兜底读取，界面就不用再填。

生产构建（排盘与教学内容完整可用；AI 功能需配合下方 Vercel 部署或自建 `/api/tutor` 代理）：

```bash
npm run build && npm run preview
```

## 部署（Vercel）

仓库已含 `vercel.json`（Vite 框架、`dist` 输出、`api/tutor.ts` Edge Function），关联仓库后推送即自动部署：

1. Vercel 新建项目 → Import 本仓库 → Framework 选 **Vite**（保持默认 `dist` 输出，勿填 `build`）
2. Settings → Environment Variables 添加 **`DEEPSEEK_API_KEY`**（你的 DeepSeek API key，勾 Production + Preview），可选配置 `DEEPSEEK_MODEL`（默认 `deepseek-flash`）与 `DEEPSEEK_ENDPOINT`（默认 `https://api.deepseek.com/chat/completions`），添加后 Redeploy 一次生效
3. 不配环境变量也能用：访客在「问助教」面板里填自己的 Key 即可（Key 只存在访客自己浏览器里）

线上地址：`https://workspace-chancelus-projects.vercel.app/`

## 技术栈

React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui + lucide-react。
排盘与历法全部本地计算（立春换年、节气换月、儒略日推日柱、五虎遁五鼠遁），无后端依赖；
AI 能力经 `/api/tutor` 代理转发至 DeepSeek V4.1 Flash（`deepseek-flash`，OpenAI 兼容接口，SSE 流式，支持视觉识盘）——本地开发走 Vite 开发代理，生产走 Vercel Edge Function（`api/tutor.ts`），Key 优先级：请求头 > 环境变量 `DEEPSEEK_API_KEY`。

## 项目结构

```
src/
├── lib/
│   ├── liuyao/          # 六爻：历法 / 排盘引擎 / 断卦规则 / 教学数据 / 助教上下文
│   ├── bazi/            # 八字：排盘引擎（十神/旺衰/神煞/大运）/ 用神·大运·流年分析 / 典籍 prompt
│   └── geo/             # 真太阳时：省市经度数据 / 经度修正与均时差
├── components/
│   ├── liuyao/          # 六爻页：输入面板 / 排盘板 / 九步工作流 / 歌诀 / 助教组件
│   ├── bazi/            # 八字页：命盘表 / 十三步工作流 / 典籍速查
│   └── geo/             # 出生地 + 时间输入（真太阳时换算明细）
└── data/                # 六十四卦数据
```

## 双语与可索引落地页

- **语言切换**：默认中文。顶栏「中文 / EN」切换外壳、导航与模块标题层文案，并同步 `<html lang>` 与文档标题；选择记在本机 `localStorage`（键 `yarrow-pro-lang`）。英文深链 `/pro/?lang=en#qimen` 启动后写入本机并清掉 URL 参数（保留 hash 路由）。典籍原文、盘面数据与步骤教学内容保持中文，不做机器翻译。
- **落地页**：真实路径上的静态 HTML，不跑 JS 也能读；每页有独立的 `title` / `description` / canonical / hreflang（`en`、`zh-CN`、`x-default`）/ OG / JSON-LD（`SoftwareApplication` + `FAQPage`）：

| 中文 | 英文 |
|---|---|
| `/pro/`（总览，嵌在应用外壳里） | `/pro/en` |
| `/pro/liuyao` | `/pro/en/liuyao` |
| `/pro/bazi` | `/pro/en/bazi` |
| `/pro/qimen` | `/pro/en/qimen` |
| `/pro/meihua` | `/pro/en/meihua` |
| `/pro/almanac` | `/pro/en/almanac` |

- **生成方式**：`scripts/landings/` 在 `vite build` 时产出。`transformIndexHtml` 给 `dist/index.html` 换上总览页的 SEO 标签并嵌入总览内容（无 JS 时可见；有 JS 时由 `.js #pro-landing{display:none}` 隐藏、应用挂载后移除，应用内由「关于专业版」面板承接同一份文案）；`closeBundle` 写出其余 11 个落地页与 `sitemap.xml`。全程本地字符串渲染，不起浏览器、不联网，输出只取决于仓库内容。
- **文案来源**：`src/landings/`（应用与生成器共用一份）。事实取自站内既有数据与文案（README、各模块 knowledge / constants、页脚说明）；典籍引文保持中文原文并附解读。
- **验证**：`npm test`（`tests/landings.test.ts`、`tests/i18n.test.ts`）、`npm run test:e2e`（`e2e/i18n.spec.ts`）。`node scripts/serve-check.mjs` 按线上路由形态（`/pro` 前缀、目录索引、Edge API）提供构建产物，便于用 curl 逐项核对。

## 说明与免责

- 节气换月采用通用近似公式（误差 ±1 天），交节当日请自行核对月建
- 旺衰判定为教学量化模型，细论还需参看合化、通关与调候
- 八字典籍原文未内置，AI 按典籍的体系方法解读
- 术数是传统文化中的趋势参考，非科学预测工具；涉及健康与重大决策，请以现实专业意见为准
