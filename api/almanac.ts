// Vercel Edge Function：/api/almanac —— 每日黄历摘要（只读，供快捷指令、小组件等轻量入口使用）
// 全部逻辑在 src/lib/almanac/summary.ts：本地历法计算，无模型调用、无密钥、无写入。
import { handleAlmanacSummaryRequest } from '../src/lib/almanac/summary.js';

export const config = { runtime: 'edge' };

export default function handler(req: Request): Response {
  return handleAlmanacSummaryRequest(req);
}
