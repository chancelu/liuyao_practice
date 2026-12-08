// 文本工具：HTML 转义、去标签、字数统计。生成器与测试共用。

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** 转义文本节点 / 属性值里的五个特殊字符 */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

/** JSON 嵌入 <script type="application/ld+json"> 时防止提前闭合脚本块 */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** 取 <main>…</main> 的可见文本（去脚本/样式/标签，还原五个实体） */
export function extractMainText(html: string): string {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (!main) return '';
  return main[1]
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => {
      switch (name) {
        case 'amp': return '&';
        case 'lt': return '<';
        case 'gt': return '>';
        case 'quot': return '"';
        default: return "'";
      }
    })
    .replace(/\s+/g, ' ')
    .trim();
}

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;
const LATIN = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

export interface WordCount {
  /** 折算词数：英文按空格分词；中文没有空格，按「一个词约两个字」把汉字数折半后取整 */
  words: number;
  /** 汉字数 */
  cjk: number;
  /** 拉丁字母/数字词数 */
  latin: number;
}

export function countWords(text: string): WordCount {
  const cjk = (text.match(CJK) ?? []).length;
  const latin = (text.match(LATIN) ?? []).length;
  return { cjk, latin, words: Math.round(cjk / 2) + latin };
}

/** 标题「按渲染结果」的长度：按 Unicode 码点计（一个汉字 = 1） */
export function titleLength(title: string): number {
  return [...title].length;
}
