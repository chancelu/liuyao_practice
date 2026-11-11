// Vercel Edge Function：/api/qimen —— 时家转盘奇门盘摘要（只读，供小组件、快捷指令等轻量入口使用）
// 全部逻辑在 src/lib/qimen/summary.ts：本地排盘计算，无模型调用、无密钥、无写入。
import { handleQimenSummaryRequest } from '../src/lib/qimen/summary.js';

export const config = { runtime: 'edge' };

export default function handler(req: Request): Response {
  return handleQimenSummaryRequest(req);
}
