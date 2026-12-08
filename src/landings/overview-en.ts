// Overview landing page (English). Kept in its own file so the in-app "About Pro" panel does not pull the five module pages into the app bundle.
import type { LandingPage } from './types';

export const overviewEn: LandingPage = {

    slug: 'overview',
    seo: {
      title: 'Yarrow Pro — Liuyao, BaZi, Qi Men, Mei Hua and Almanac',
      description:
        'Yarrow Pro: nine-step Liuyao, thirteen-step BaZi, eleven-step Qi Men and ten-step Mei Hua study workflows, plus a daily Chinese almanac. Free, no login.',
    },
    appName: 'Yarrow Pro',
    features: ['Nine-step Liuyao workflow', 'Thirteen-step BaZi workflow', 'Eleven-step Qi Men Dun Jia workflow', 'Ten-step Mei Hua Yi Shu workflow', 'Daily Chinese almanac', 'Screenshot entry', 'Outcome notebook', 'AI tutor'],
    content: {
      eyebrow: 'Yarrow Pro · Overview',
      h1: 'A study workflow for Chinese divination arts: Liuyao, BaZi, Qi Men, Mei Hua and a daily almanac',
      lede: 'A reference workbench for people who already know the basics. All five modules share one interface: the chart is computed locally in your browser, then the reasoning is broken into numbered steps that show how each step is worked, why, and which classical text it comes from. Every step has a "classics" zone and a "practice" zone. Free, no login.',
      cta: 'Open Yarrow Pro',
      ctaNote: 'Opens on the Liuyao module; switching tabs never clears what you have entered.',
      sections: [
        {
          id: 'modules',
          heading: 'Five modules, one workflow',
          paragraphs: ['Each module has its own page describing what it computes, which texts it draws on and how many study steps it has:'],
          items: [
            { term: 'Liuyao · nine steps', slug: 'liuyao', text: 'Jing Fang najia with coins instead of yarrow: casting, building the chart, choosing the useful line, strength and generation or control, then the full reading.' },
            { term: 'BaZi · thirteen steps', slug: 'bazi', text: 'Ziping Four Pillars: ten gods, a scored strength model, the useful god, the pattern, luck pillars and annual or monthly timing.' },
            { term: 'Qi Men Dun Jia · eleven steps', slug: 'qimen', text: 'Hourly rotating-plate charts set by the chaibu method: nine stars, eight gates, eight spirits and the three wonders and six yi on a nine-palace board.' },
            { term: 'Mei Hua Yi Shu · ten steps', slug: 'meihua', text: 'Casting from the Xiantian trigram numbers: seven casting methods, the primary, nuclear and changed hexagrams, and ti-yong generation and control.' },
            { term: 'Daily almanac', slug: 'almanac', text: 'Changes at Beijing midnight: suitable and avoidable activities, pillars, spirits, directions, solar terms and the twelve double-hours.' },
          ],
        },
        {
          id: 'zones',
          heading: 'Two knowledge zones: what the classics say, and what practitioners do',
          paragraphs: [
            'The "classics" zone quotes the source text or the course verses and adds a plain-language reading line by line, so a quotation is never left unexplained.',
            'The "practice" zone records working consensus and school-specific usage that the classics do not cover, each entry labelled with its source or school (for example Zengshan Buyi, Huangjin Ce, the pattern school or the strength school). It is kept separate from the classics zone.',
          ],
        },
        {
          id: 'tools',
          heading: 'Entry, review and tutor',
          items: [
            { term: 'Screenshot entry', text: 'For Liuyao and BaZi you can upload or paste a screenshot of an existing chart. An AI vision model reads it by default, and an offline OCR engine bundled with the site is the fallback. The result is shown for you to check and is written into the chart only after you confirm it.' },
            { term: 'Outcome notebook', text: 'Save the input parameters and a short summary of the reading in this browser, record later whether it came true, partly came true or did not, and reload the original chart in one click.' },
            { term: 'AI tutor', text: 'Ask about any step, or open the global panel in the corner. The tutor needs a model key: enter your own OpenAI-compatible endpoint and key (stored only in this browser) or use the site default when one is configured.' },
          ],
        },
        {
          id: 'time',
          heading: 'True solar time and the calendar',
          paragraphs: [
            'Liuyao, BaZi, Qi Men and Mei Hua let you pick a province and city; the time is then corrected for longitude and the equation of time. Without a place, Beijing time is used.',
            'Month changes at solar terms and the year change at Lichun use a general approximation (±1 day), so check the month pillar, the yin or yang direction and the chart number yourself on a term-change day.',
          ],
        },
        {
          id: 'framing',
          heading: 'A traditional art, not a verified prediction',
          paragraphs: [
            'These methods are models of thought and a reference for tendencies within Chinese traditional culture. They are not scientific prediction and guarantee no outcome. For health, finance, legal matters and major decisions, rely on real conditions and professional advice.',
          ],
        },
      ],
      faqHeading: 'Frequently asked questions',
      faq: [
        { q: 'Is Pro paid? Do I need an account?', a: 'There is no payment and no registration or login. Charting and calendar maths run locally in the browser and call no paid API.' },
        { q: 'Does it work without a model key?', a: 'Yes. Charting, the study steps, both knowledge zones, the outcome notebook and the almanac do not depend on a model. Only the AI tutor and the online screenshot engine need a key; without one, screenshot entry can use the offline OCR engine.' },
        { q: 'Is my chart data uploaded?', a: 'Charts are computed in your browser. The outcome notebook and your model key stay in this browser’s localStorage; the key is sent with requests to this site’s forwarding proxy and is never written to a file or a repository.' },
      ],
      disclaimer: 'A reference to traditional arts and folk culture, not scientific prediction, and not medical, financial or legal advice.',
    },
};
