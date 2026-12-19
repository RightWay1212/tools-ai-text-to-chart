import type { AnalysisResult, Suggestion } from '@/lib/analysis'

// 依 result.segments 與各段 suggestions 的順序，收集已選建議。
// 順序與勾選順序無關；不存在的 id 忽略；重複 id 只回傳第一次出現的位置。
export function selectedSuggestions(
  result: AnalysisResult,
  selected: ReadonlySet<string>,
): Suggestion[] {
  const out: Suggestion[] = []
  if (selected.size === 0) return out
  const seen = new Set<string>()
  for (const seg of result.segments) {
    for (const s of seg.suggestions) {
      if (selected.has(s.id) && !seen.has(s.id)) {
        seen.add(s.id)
        out.push(s)
      }
    }
  }
  return out
}
