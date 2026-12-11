// Landing page copy (English). Every fact is taken from the app's own data and copy
// (README, each module's knowledge / constants, the module footers); no new classical
// citations and no predictive claims. Classical quotations stay in the original Chinese
// with an English gloss, the same way the main site does it.
import type { LandingPagesByLang } from './types';
import { overviewEn } from './overview-en';

export const LANDING_PAGES_EN: LandingPagesByLang = {
  overview: overviewEn,

  liuyao: {
    slug: 'liuyao',
    seo: {
      title: 'Liuyao Calculator — Nine-Step Study Workflow | Yarrow Pro',
      description:
        'Free Liuyao chart and nine-step study workflow: coin casting, najia assembly, six relatives, void and breaks, the useful line, strength and a full reading.',
    },
    appName: 'Yarrow Pro · Liuyao nine-step study',
    features: ['Najia chart assembly', 'Six relatives and six spirits', 'Shi, ying and hexagram body', 'Void, breaks and hidden movement', 'Useful line selection', 'Nine-step study workflow', 'Core verses reference', 'Outcome notebook'],
    content: {
      eyebrow: 'Liuyao · four volumes on najia',
      h1: 'Liuyao charting and a nine-step study workflow',
      lede: 'Charts are built with the Jing Fang najia method: enter the results of six coin tosses and the casting time, and the chart is assembled for you. A nine-step workflow then shows how each step is worked, why, and which classical text it comes from.',
      cta: 'Open the Liuyao module',
      ctaNote: 'Free, no login; the chart is computed locally in your browser.',
      sections: [
        {
          id: 'engine',
          heading: 'What the chart computes',
          paragraphs: [
            'Enter the six tosses of three coins (single, split, double and crossing, which give young yang, young yin, old yang and old yin) and the casting time; an optional place applies a true-solar-time correction. The engine then works out:',
            'The question and its category decide the useful line (wealth uses the wife-wealth line, career the official-ghost line, exams the parent line, and so on), and you can override it. Ten worked examples from the course load in one click.',
          ],
          items: [
            { term: 'Chart assembly', text: 'Najia stem and branch assignment with five elements, the palace of the hexagram, the shi and ying lines and the hexagram body.' },
            { term: 'Relatives and spirits', text: 'The six relatives follow the five-element relation to the palace of the primary hexagram; the six spirits start from the day stem.' },
            { term: 'Movement parameters', text: 'Void, month-break, day-break, hidden movement, advancing and retreating transformations, returning generation and control, hidden spirits, the nuclear hexagram, reverse and hidden repetition.' },
          ],
        },
        {
          id: 'steps',
          heading: 'The nine steps',
          ordered: true,
          items: [
            { term: 'Casting the image', text: 'Six tosses build the hexagram and its moving lines' },
            { term: 'Fixing the time', text: 'Four pillars, month command and day branch' },
            { term: 'Palace, shi and ying', text: 'Assign the palace, the shi and ying lines and the hexagram body' },
            { term: 'Najia assignment', text: 'Attach stems, branches and five elements', knowledgeStep: 4, example: 'Identify the inner and outer trigrams first, then use the fixed branch table. A Kun-palace wood line must be Wife-Wealth because wood is controlled by the palace’s metal element; this checks internal consistency, not a future event.', practice: 'Najia assignment is a fixed lookup, not AI inference. If the branch assignment is wrong, every later Six Relatives and strength calculation is wrong too. Verify the pure-palace sequence before interpreting.' },
            { term: 'Relatives and spirits', text: 'Six relatives and six spirits' },
            { term: 'Movement parameters', text: 'Void, breaks, hidden movement, reverse and hidden repetition' },
            { term: 'Choosing the useful line', text: 'Main and auxiliary lines; how to choose when a line doubles', knowledgeStep: 7, example: '“Will I be admitted?” takes the Parents line for the admission notice; “Does this job have prospects?” takes the Officer line for the role. The same workplace question needs a different useful line when the real object of concern changes.', practice: 'Translate the question into what the querent actually wants before selecting a line. When two candidates remain, compare moving, self/other, strength, void and damage; do not select whichever supports the preferred answer.' },
            { term: 'Strength and generation', text: 'Month and day effects; source and hostile lines', knowledgeStep: 8, example: 'A line sharing the month command’s element starts in the strongest seasonal grade. Then inspect the day and moving-line support or conflict separately; a source line can rescue a weak useful line, while a strong hostile line can challenge a strong one.', practice: 'Do not collapse month, day and moving-line effects into one vague “strong” label. Record seasonal strength first, then the source-versus-hostile balance. This is a traditional strength model, not a probability score.' },
            { term: 'The full reading', text: 'Outcome, timing, and the hexagram image as support', knowledgeStep: 9, example: 'A complete reading compares the selected useful line, calendar strength, moving lines, source/hostile relationships and the changed figure. If an input or source is absent, it must be marked missing rather than invented.', practice: 'Keep calculation, classical source and AI interpretation as separate layers. AI may explain or organize the result, but it must not change the cast, choose a different chart or hide uncertainty.' },
          ],
        },
        {
          id: 'zones',
          heading: 'Three blocks in every step',
          paragraphs: [
            'Every step is laid out the same way: a green teaching box explains how to work the step, the "classics" zone quotes the source text or course verses with a plain-language reading, and the "practice" zone adds working consensus and school-specific usage that the classics do not cover, each entry labelled with its source, such as Zengshan Buyi, Buzheng Zhengzong, Huangjin Ce or Huozhulin.',
          ],
        },
        {
          id: 'verse',
          heading: 'Verses, review and tutor',
          paragraphs: [
            'A quick-reference panel collects the verses to memorise from Volumes 1, 3 and 4 on chart assembly and the useful line. The outcome notebook saves the current hexagram in this browser so you can record later whether the reading came true and reload it in one click. The AI tutor can be asked about any step.',
          ],
        },
        {
          id: 'public-guides',
          heading: 'Continue with the public guides',
          items: [
            { term: 'Changing lines: 6, 7, 8, 9', text: 'Learn the transformation rule and use the simpler six-value calculator before moving into full Najia analysis.', href: 'https://www.yarrow.life/guides/changing-lines-explained' },
            { term: 'What is Liu Yao divination?', text: 'Review the method, history and a reproducible reading example in the public editorial guide.', href: 'https://www.yarrow.life/guides/what-is-liuyao' },
            { term: 'Methodology and limitations', text: 'See how Yarrow separates deterministic charting from interpretation and predictive claims.', href: 'https://www.yarrow.life/methodology' },
          ],
        },
      ],
      quote: {
        source: 'Course Vol. 1, Lesson 38',
        text: '当令者旺，令生者相，生令者休，克令者囚，令克者死。',
        gloss: 'Take the five element of the month command as the "command": a line of the same element is strongest, one the command generates is next, one that generates the command is drained, one that controls the command is trapped, and one the command controls is weakest.',
      },
      faqHeading: 'Frequently asked questions',
      faq: [
        { q: 'What do I need to cast a chart?', a: 'The results of six tosses and the casting time. Place, question and category are optional; the place is used for the true-solar-time correction.' },
        { q: 'How is the useful line chosen?', a: 'It follows the category of the question: wealth uses the wife-wealth line, career the official-ghost line, exams and documents the parent line, illness the official-ghost line, and so on. You can change it by hand. The same matter asked in different words can call for a different line.' },
        { q: 'Is my chart saved?', a: 'Only if you save it to the outcome notebook, and then only in this browser: it stores the input parameters and a short summary, not long AI texts.' },
      ],
      disclaimer: 'Liuyao is a traditional art read for tendencies, not a verified prediction; real decisions depend on actual circumstances.',
    },
  },

  bazi: {
    slug: 'bazi',
    seo: {
      title: 'BaZi Calculator — Thirteen-Step Study Workflow | Yarrow Pro',
      description:
        'Free BaZi (Four Pillars) chart and thirteen-step study workflow: ten gods, hidden stems, twenty spirits, a scored strength model, luck pillars and annual timing.',
    },
    appName: 'Yarrow Pro · BaZi thirteen-step study',
    features: ['Four pillars, ten gods, hidden stems', 'Twenty spirits', 'Three-factor strength score', 'Luck pillars, years and months', 'Thirteen-step study workflow', 'Life-area quick reference', 'Outcome notebook', 'AI chart reading'],
    content: {
      eyebrow: 'BaZi · Ziping classics',
      h1: 'BaZi charting and a thirteen-step study workflow',
      lede: 'Four Pillars charts follow the Ziping method: enter the birth date, time, place and sex, or type the four pillars directly. The chart, ten gods, strength, luck pillars and annual timing are computed at once, then a thirteen-step workflow explains the basis of each step.',
      cta: 'Open the BaZi module',
      ctaNote: 'Free, no login; the chart is computed locally in your browser.',
      sections: [
        {
          id: 'chart',
          heading: 'What the chart computes',
          paragraphs: [
            'The chart shows the four pillars, ten gods, hidden stems, the twelve life stages of the day master, the self-sitting stage, nayin, void and the taiyuan, and marks twenty spirits (Nobleman, Wenchang, Emolument, Goat Blade, Peach Blossom, Post Horse, Canopy, General Star and others).',
            'Strength is scored on three factors: 50 for seasonal command (the month carries the most weight), 30 for roots in the branches, and 20 for support from the stems. The result falls into five grades: follow-strong, somewhat strong, balanced, somewhat weak and follow-weak. Luck pillars run forward for yang-year males and yin-year females and backward otherwise, start at three days to a year, and cover eight pillars.',
          ],
        },
        {
          id: 'steps',
          heading: 'The thirteen steps',
          ordered: true,
          paragraphs: ['A final step, "the complete reading", asks the AI tutor to tie the results together.'],
          items: [
            { term: 'Day master', text: 'The temperament of the ten stems' },
            { term: 'Month command', text: 'Season and climate; the seed of climate adjustment' },
            { term: 'Strength', text: 'Command 50, roots 30, support 20' },
            { term: 'Choosing the useful god', text: 'Support or restrain, then climate, mediation, or following' },
            { term: 'Checking the useful god', text: 'Is it present, rooted and unharmed?' },
            { term: 'Pattern', text: 'Outer patterns first, then the regular pattern and its success or failure' },
            { term: 'Reading people with the ten gods', text: 'Ten gods by palace, inner and outer' },
            { term: 'Punishments, clashes, combinations, harms', text: 'Triggers; the closer, the stronger' },
            { term: 'Spirits', text: 'Colour, not verdicts' },
            { term: 'Luck pillars', text: 'Forward or backward; three days to a year' },
            { term: 'Luck-pillar analysis', text: 'Tone from likes and dislikes; triggers from clashes and combinations' },
            { term: 'Annual timing', text: 'Value, clash, movement, combination, filling and completion' },
            { term: 'Monthly refinement', text: 'Timing down to the month' },
          ],
        },
        {
          id: 'refs',
          heading: 'Quick references and classical sources',
          paragraphs: [
            'The study page also carries a life-area quick reference (career, wealth, marriage, health, relatives, study and talent), a cross-check list to run before concluding, and mnemonic verses for the workflow. Interpretation draws on eight texts: Sizhu Yucexue, Qianli Minggao, Yuanhai Ziping, Ziping Zhenquan, Ditiansui, Qiongtong Baojian, Sanming Tonghui and Shenfeng Tongkao.',
          ],
        },
        {
          id: 'entry',
          heading: 'Two ways to enter the data',
          paragraphs: [
            '"Birth data" takes the date, time, place (with true-solar-time correction) and sex. If you know the eight characters but not the birth date, "direct pillars" lets you pick the four pillars and type the starting age of the luck cycle; the birth year is optional and is used to place the luck pillars and years. You can also import a screenshot of a chart, which is checked by hand before it is written in.',
          ],
        },
      ],
      quote: {
        source: 'Ziping Zhenquan, "On the Useful God"',
        text: '八字用神，专求月令。以月令用神为经，以诸神为纬。',
        gloss: 'The month command carries the first weight in a chart: it is the climate at the moment of birth and sets the innate strength of every element, so pattern, strength and climate adjustment all start from it.',
      },
      faqHeading: 'Frequently asked questions',
      faq: [
        { q: 'Can I cast a chart without a birth time?', a: 'Yes. Use "direct pillars" to enter the four pillars and type the starting age of the luck cycle. The birth year is optional and only helps place the luck pillars and years.' },
        { q: 'How is strength scored?', a: '50 for seasonal command, 30 for roots and 20 for support, with the itemised breakdown shown. It is a teaching model that cannot handle combinations that change an element or mediation between elements, so a detailed reading still needs manual correction.' },
        { q: 'Are the classical texts included in full?', a: 'The classics zone quotes key passages with a plain-language reading, not whole books. The AI reading follows the methods of those texts.' },
      ],
      disclaimer: 'BaZi is a traditional art read for tendencies, not a verified prediction; major life decisions depend on effort and professional advice.',
    },
  },

  qimen: {
    slug: 'qimen',
    seo: {
      title: 'Qi Men Dun Jia Calculator — 11-Step Workflow | Yarrow Pro',
      description:
        'Free Qi Men Dun Jia calculator: hourly rotating-plate charts by the chaibu method, a nine-palace board with nine stars, eight gates, eight spirits, void and patterns.',
    },
    appName: 'Yarrow Pro · Qi Men Dun Jia eleven-step study',
    features: ['Chaibu chart number', 'Nine-palace board', 'Nine stars, eight gates, eight spirits', 'Three wonders and six yi', 'Void, horse star, punishment, tomb', 'Eleven-step study workflow', 'Outcome notebook', 'Full AI reading'],
    content: {
      eyebrow: 'Qi Men Dun Jia · hourly rotating plate',
      h1: 'Qi Men Dun Jia charting and an eleven-step study workflow',
      lede: 'Set up a chart for the current moment or any chosen time: the solar term, its three periods and the chaibu method fix the yin or yang direction and the chart number, and the nine-palace board shows the nine stars, eight gates, eight spirits and the three wonders and six yi. An eleven-step workflow then works through the chart to a full reading.',
      cta: 'Open the Qi Men module',
      ctaNote: 'Free, no login; the chart is computed locally in your browser.',
      sections: [
        {
          id: 'chart',
          heading: 'What is on the board',
          paragraphs: [
            'The palaces are laid out Xun 4, Li 9, Kun 2, Zhen 3, centre 5, Dui 7, Gen 8, Kan 1, Qian 6. In each cell the top right shows the spirit, the middle the star and the gate, the large lower-left character is the heaven-plate stem and the lower right the earth-plate stem. Dashed cells are void; the horse star, punishment, tomb entry and gate pressure are marked.',
            'The system is hourly rotating-plate Qi Men: the chaibu method sets the chart number, the Tianqin star is lodged in palace Kun 2, and the zhishi gate flies by the hour branch. You can add a place for a true-solar-time correction, or set the chart number with a spoken number from 1 to 9.',
          ],
        },
        {
          id: 'steps',
          heading: 'The eleven steps',
          ordered: true,
          items: [
            { term: 'Fix the chart', text: 'Solar term, three periods, yin or yang direction, chart number' },
            { term: 'Lay the earth plate', text: 'Three wonders and six yi, forward for yang and backward for yin' },
            { term: 'Find zhifu and zhishi', text: 'The ten-day cycle of the hour pillar and the hidden yi' },
            { term: 'Turn the heaven plate', text: 'Zhifu joins the hour stem; the nine stars rotate' },
            { term: 'Place the eight gates', text: 'Zhishi follows the hour branch; gate pressure' },
            { term: 'Place the eight spirits', text: 'Zhifu follows its star, forward for yang and backward for yin' },
            { term: 'Mark the board', text: 'Void, horse star, punishment, tomb entry' },
            { term: 'Choose the useful marker', text: 'Day stem for the person, hour stem for the matter, plus specific markers' },
            { term: 'Read the patterns', text: 'Auspicious and inauspicious patterns, repetition and reversal, the five-unmet hour' },
            { term: 'Other schools', text: 'Yin-plate, flying-plate and folk methods' },
            { term: 'The full reading', text: 'Complete AI interpretation, timing and decisions' },
          ],
        },
        {
          id: 'yongshen',
          heading: 'Useful markers and the reading',
          paragraphs: [
            'The general rule is "the day stem is the person, the hour stem is the matter". On top of that, career, wealth, relationships, health, study, litigation, travel, property and relatives each have their own markers. The AI can classify your question for you, or you can choose the category by hand.',
            'Charting follows Yanbo Diaosou Ge, Dunjia Yanyi, Qimen Dunjia Tongzong and Shenqi zhi Men. One chart answers one question; cast again for the next matter.',
          ],
        },
        {
          id: 'widget',
          heading: 'Widget endpoint',
          paragraphs: [
            'A read-only endpoint, GET /pro/api/qimen, returns a summary of the chart for the current double-hour as JSON, plain text or a one-line brief, for shortcuts and home-screen widgets. The chart changes every two hours; the endpoint accepts a longitude and an optional date and time within 1901–2100.',
          ],
        },
      ],
      quote: {
        source: 'Yanbo Diaosou Ge',
        text: '阴阳顺逆妙难穷，二至还乡一九宫。若能了达阴阳理，天地都来一掌中。',
        gloss: 'The division between yin and yang charts falls at the winter and summer solstices: after the winter solstice charts run forward (yang), after the summer solstice they run backward (yin), and both solstices start from palace Kan 1 and Li 9.',
      },
      faqHeading: 'Frequently asked questions',
      faq: [
        { q: 'Do I need to give a number to set the chart?', a: 'No. By default the chart is set from the time: the solar term and its three periods plus the day branch. Setting it with a spoken number is an optional folk method.' },
        { q: 'Why does the chart change every two hours?', a: 'Hourly Qi Men takes its input only down to the double-hour, so minutes do not move any palace and each double-hour has its own chart.' },
        { q: 'Which schools are supported?', a: 'Charting uses the hourly rotating plate with the chaibu method. Yin-plate, flying-plate and ritual schools are compared in step ten and do not affect the chart.' },
      ],
      disclaimer: 'Qi Men Dun Jia is an ancient model for timing and direction, offered for study rather than as verified prediction; real decisions depend on actual circumstances.',
    },
  },

  meihua: {
    slug: 'meihua',
    seo: {
      title: 'Mei Hua Yi Shu Calculator — 10-Step Workflow | Yarrow Pro',
      description:
        'Free Mei Hua Yi Shu (plum blossom numerology) casting and ten-step study workflow: seven methods, primary, nuclear and changed hexagrams, ti-yong and timing.',
    },
    appName: 'Yarrow Pro · Mei Hua Yi Shu ten-step study',
    features: ['Seven casting methods', 'Xiantian trigram numbers', 'Primary, nuclear and changed hexagrams', 'Ti-yong generation and control', 'Seasonal strength', 'Image correspondences', 'Timing by trigram numbers', 'Outcome notebook'],
    content: {
      eyebrow: 'Mei Hua Yi Shu · Xiantian numbers',
      h1: 'Mei Hua Yi Shu casting and a ten-step study workflow',
      lede: 'Turn the numbers of the moment into a hexagram: choose one of seven casting methods, read the primary, nuclear and changed hexagrams side by side, then follow a ten-step workflow from ti-yong generation and control through seasonal strength to image correspondences and timing.',
      cta: 'Open the Mei Hua module',
      ctaNote: 'Free, no login; the hexagram is computed locally in your browser.',
      sections: [
        {
          id: 'methods',
          heading: 'Seven ways to cast',
          paragraphs: ['Every method reduces to the Xiantian trigram numbers: Qian 1, Dui 2, Li 3, Zhen 4, Xun 5, Kan 6, Gen 7, Kun 8. Divide by 8 for the trigram and by 6 for the moving line.'],
          items: [
            { term: 'Date and time (classic)', text: 'The year branch number plus the lunar month and day gives the upper trigram; add the hour number for the lower trigram, and the total gives the moving line.' },
            { term: 'Spoken numbers', text: 'One or two numbers said on the spot; with one number, the hour number completes the lower trigram.' },
            { term: 'Digit strings', text: 'A licence plate, phone number or serial number is split into two halves and summed.' },
            { term: 'Written characters', text: 'Count the regular-script strokes; one character is completed by the hour, two give the upper and lower trigrams.' },
            { term: 'Sounds', text: 'Count the sounds heard: that number is the upper trigram and the hour number the lower.' },
            { term: 'External response', text: 'The trigram of the object seen, or of the direction it came from, is the upper trigram; add the hour number or a spoken number.' },
            { term: 'Direct entry', text: 'Pick the upper trigram, lower trigram and moving line by hand, to enter an example from a book.' },
          ],
        },
        {
          id: 'steps',
          heading: 'The ten steps',
          ordered: true,
          items: [
            { term: 'Cast', text: 'Xiantian numbers, seven methods' },
            { term: 'Primary hexagram', text: 'Upper and lower trigrams, moving line' },
            { term: 'Changed hexagram', text: 'The moving line flips' },
            { term: 'Nuclear hexagram', text: 'Lines two to four and three to five' },
            { term: 'Ti and yong', text: 'The trigram with the moving line is yong' },
            { term: 'Ti-yong generation and control', text: 'Five relations, the general rule of outcome' },
            { term: 'Seasonal strength', text: 'The month element: thriving, supported, resting, trapped, dead' },
            { term: 'Image correspondences', text: 'Matching the ten thousand images' },
            { term: 'Timing', text: 'Trigram numbers, speed from strength' },
            { term: 'The full reading', text: 'Complete AI interpretation, outcome and advice' },
          ],
        },
        {
          id: 'tiyong',
          heading: 'Ti, yong and timing',
          paragraphs: [
            'The trigram that contains the moving line is yong, the other is ti: ti stands for the person asking, yong for the matter. Five relations set the tone: yong generates ti (very auspicious), equal (auspicious), ti controls yong (slightly auspicious), ti generates yong (slightly inauspicious), yong controls ti (very inauspicious).',
            'Timing uses the trigram numbers: upper plus lower plus the moving line; a strong ti brings a quick result, a weak ti a slow one. Mei Hua has no fixed useful line: what the matter "is" comes from the image correspondences, and your question goes straight into the AI reading context.',
          ],
        },
        {
          id: 'books',
          heading: 'Sources',
          paragraphs: ['Based on Mei Hua Yi Shu (attributed to Shao Yong), the Book of Changes with its commentaries, and Yishu Yicuo Jin.'],
        },
      ],
      quote: {
        source: 'Mei Hua Yi Shu, "The General Rule of Ti and Yong"',
        text: '用生体，有进益之喜；体克用，诸事小吉；体用比和，百事顺遂；体生用，有耗失之患；用克体，诸事大凶。',
        gloss: 'The five ti-yong relations set the tone of a reading: the matter helps me (very auspicious), I master the matter (slightly auspicious), we are in harmony (smooth), I spend myself on the matter (slightly inauspicious), the matter overcomes me (very inauspicious).',
      },
      faqHeading: 'Frequently asked questions',
      faq: [
        { q: 'How does Mei Hua differ from Liuyao?', a: 'Mei Hua casts from the Xiantian numbers and reads ti-yong relations and image correspondences, with no fixed useful line. Liuyao casts with coins, assigns stems and branches by najia, and leans on detailed five-element generation and control. Both read a timeline of primary, nuclear and changed hexagrams.' },
        { q: 'Does casting need true solar time?', a: 'It is optional. With a place, the time is corrected for longitude and the equation of time; without one, Beijing time is used.' },
        { q: 'How is seasonal strength decided?', a: 'By the element of the month branch: the element in command thrives, what it generates is supported, what generates it rests, what controls it is trapped, and what it controls is dead. A strong ti can carry a matter; a weak ti discounts even a good sign.' },
      ],
      disclaimer: 'Mei Hua Yi Shu is an ancient model of analogy by image, offered for study rather than as verified prediction.',
    },
  },

  almanac: {
    slug: 'almanac',
    seo: {
      title: 'Daily Chinese Almanac — Activities and Hours | Yarrow Pro',
      description:
        'Free daily Chinese almanac in Beijing time: suitable and avoidable activities, lunar date, pillars, spirits, directions, solar terms and the twelve double-hours.',
    },
    appName: 'Yarrow Pro · Daily Chinese almanac',
    features: ['Suitable and avoidable activities', 'Lunar date and festivals', 'Pillars and nayin', 'Twelve officers and yellow or black path', 'Twenty-eight mansions and clash', 'Auspicious directions', 'Solar terms and festivals', 'Twelve double-hours in thirteen segments'],
    content: {
      eyebrow: 'Daily almanac · Beijing time',
      h1: 'Daily Chinese almanac: suitable activities, hours and solar terms',
      lede: 'The day changes at 00:00 Beijing time. The full almanac for the day is computed in your browser: suitable and avoidable activities, the lunar date and festivals, pillars and nayin, spirits, directions, solar terms and the twelve double-hours.',
      cta: 'See today’s almanac',
      ctaNote: 'Free, no login; no model calls and nothing inferred from your birth data.',
      sections: [
        {
          id: 'content',
          heading: 'What the page shows',
          items: [
            { term: 'Suitable and avoidable today', text: 'Every entry of the almanac table is kept, split into "suitable" and "avoid" columns instead of being collapsed into one score.' },
            { term: 'Calendar and spirits', text: 'Year, month and day pillars with nayin, the twelve officers, the duty spirit and the yellow or black path, the twenty-eight mansions, the day clash and its direction, the fetal-god directions, auspicious and inauspicious spirits, and Pengzu’s hundred taboos.' },
            { term: 'Directions of the auspicious spirits', text: 'Where the wealth, joy, fortune, yang-noble and yin-noble spirits sit that day.' },
            { term: 'Solar terms and festivals', text: 'The previous term, any term change or festival today, and the next term, with term-change times in Beijing time.' },
            { term: 'The twelve double-hours', text: 'The Zi hour is split into early and late, making thirteen segments; each lists its duty spirit, suitable and avoidable items, clash and directions, and the current hour is marked.' },
          ],
        },
        {
          id: 'update',
          heading: 'Updates and time zone',
          paragraphs: [
            'The calendar follows the civil date in Asia/Shanghai and does not change with your device country or system time zone. The page checks the clock every minute while it is in the foreground and rolls over after Beijing midnight; it recalculates at once when you return to the tab or refocus the window. This is a timer inside the page, not a server push.',
            'The hour algorithm enters the late Zi hour at 23:00, so the early and late Zi segments can differ in pillar, duty spirit and their suitable and avoidable lists; the "current" mark is recalibrated every minute.',
          ],
        },
        {
          id: 'howto',
          heading: 'How to read it',
          paragraphs: [
            'The duty spirit, the officer, the mansion and the activity lists are different traditional classifications, so one activity may be listed as suitable on a day another indicator calls inauspicious; the page shows them separately. The clash is calendar information for the day and is not used to judge the fortune of a zodiac sign. Schools differ, and terms are shown as the almanac table lists them.',
            'In the almanac’s own wording, "none" means the column has no entries, and "take no other matters" means the traditional table advises against choosing another major matter; it does not mean everyday life should stop.',
          ],
        },
        {
          id: 'api',
          heading: 'Summary endpoint',
          paragraphs: [
            'A read-only endpoint, GET /pro/api/almanac, returns a summary of the day as JSON, multi-line text or a one-line brief, for shortcuts and widgets. A date parameter selects any day from 1900 to 2100.',
          ],
        },
        {
          id: 'source',
          heading: 'Where the data comes from',
          paragraphs: [
            'Calendar data comes from lunar-javascript 1.7.7, pinned to that version and computed locally: nothing has to be generated online each day and nothing has to be redeployed. When nobody visits, no file is generated and no notification is sent.',
          ],
        },
      ],
      faqHeading: 'Frequently asked questions',
      faq: [
        { q: 'When does the almanac change day?', a: 'At 00:00 Beijing time (Asia/Shanghai). A wrong device clock changes the date, so keep your system time accurate.' },
        { q: 'Is a "suitable" listing a guarantee?', a: 'No. The table is a traditional folk reference, not a promise that something will go well. For health, pregnancy, finance, legal matters and major decisions, rely on real conditions and professional advice.' },
        { q: 'Where does the data come from?', a: 'From lunar-javascript 1.7.7, pinned to that version and computed locally: no model generation, no paid API, and no personal data stored.' },
      ],
      disclaimer: 'A reference to traditional calendar and folk culture, not a scientific prediction and not a guarantee of personal fortune or outcomes.',
    },
  },
};
