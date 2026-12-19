// POST /api/analyze（ROADMAP 7c）。只在伺服器端執行。
// 進行中：還沒呼叫 Claude；目前一律回示範結果並附原因，前端可以先依這個格式串接。

import { analyzeText, type AnalysisResult } from '@/lib/analysis'
import { isRealAnalysisEnabled, loadConfig } from '@/lib/config'
import { countChars } from '@/lib/text'

type AnalyzeResponse = { mode: 'demo' | 'ai'; reason?: string; result: AnalysisResult }

export async function POST(request: Request): Promise<Response> {
  const config = loadConfig()
  let text: unknown
  try {
    text = ((await request.json()) as { text?: unknown }).text
  } catch {
    return Response.json({ error: '請求格式錯誤' }, { status: 400 })
  }
  if (typeof text !== 'string' || text.trim() === '') {
    return Response.json({ error: '請輸入文字' }, { status: 400 })
  }
  if (countChars(text) > config.maxInputChars) {
    return Response.json({ error: `超過 ${config.maxInputChars} 字` }, { status: 413 })
  }
  const reason = isRealAnalysisEnabled(config) ? '真實分析尚未完成' : '未設定金鑰或已停用'
  const body: AnalyzeResponse = { mode: 'demo', reason, result: await analyzeText(text) }
  return Response.json(body)
}
