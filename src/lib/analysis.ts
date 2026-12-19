import { CHART_TYPES, type ChartType } from '@/lib/catalog'
import { countChars } from '@/lib/text'

// 分析結果的資料格式。之後真實 AI 與繪圖共用此契約。
// 標記範圍 start/end 的單位是 JS 字串索引（UTF-16 code unit），範圍為 [start, end)，
// 與 text.ts 的字數（code point）用途不同。

export type MarkedNumber = { text: string; start: number; end: number }
export type DataPoint = { label: string; value: number }
export type Suggestion = {
  id: string
  title: string
  chartType: ChartType
  reason: string
  data: DataPoint[]
  unit?: string // 選填；空字串視為無單位；最多 10 個字（code point）
}
export type Segment = {
  id: string
  text: string
  numbers: MarkedNumber[]
  suggestions: Suggestion[]
}
export type AnalysisResult = { segments: Segment[] }

export type ValidationResult =
  | { ok: true; value: AnalysisResult }
  | { ok: false; errors: string[] }

const UNIT_LIMIT = 10

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== ''
}

function checkString(v: unknown, path: string, errors: string[]): boolean {
  if (isNonEmptyString(v)) return true
  errors.push(path + ': 必須是非空字串')
  return false
}

function checkNumbers(numbers: unknown, text: unknown, path: string, errors: string[]): void {
  if (!Array.isArray(numbers) || numbers.length === 0) {
    errors.push(path + ': 必須是非空陣列')
    return
  }
  const textOk = typeof text === 'string'
  const ranges: Array<{ start: number; end: number }> = []
  numbers.forEach((n: unknown, i: number) => {
    const p = path + '[' + i + ']'
    if (!isRecord(n)) {
      errors.push(p + ': 必須是物件')
      return
    }
    const { start, end } = n
    let rangeOk = true
    if (typeof start !== 'number' || !Number.isInteger(start)) {
      errors.push(p + '.start: 必須是整數')
      rangeOk = false
    } else if (start < 0) {
      errors.push(p + '.start: 不可小於 0')
      rangeOk = false
    }
    if (typeof end !== 'number' || !Number.isInteger(end)) {
      errors.push(p + '.end: 必須是整數')
      rangeOk = false
    }
    const textValid = checkString(n.text, p + '.text', errors)
    if (!rangeOk || typeof start !== 'number' || typeof end !== 'number') return
    if (end <= start) {
      errors.push(p + '.end: 必須大於 start')
      return
    }
    if (textOk && end > (text as string).length) {
      errors.push(p + '.end: 超出段落文字長度')
      return
    }
    if (textOk && textValid && (text as string).slice(start, end) !== n.text) {
      errors.push(p + '.text: 與段落文字切出的內容不符')
      return
    }
    ranges.push({ start, end })
  })
  const sorted = [...ranges].sort((a, b) => a.start - b.start)
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start < sorted[i - 1].end) {
      errors.push(path + ': 標記範圍互相重疊')
      break
    }
  }
}

function checkSuggestion(s: unknown, path: string, ids: Set<string>, errors: string[]): void {
  if (!isRecord(s)) {
    errors.push(path + ': 必須是物件')
    return
  }
  if (checkString(s.id, path + '.id', errors)) {
    if (ids.has(s.id as string)) errors.push(path + '.id: id 重複')
    ids.add(s.id as string)
  }
  checkString(s.title, path + '.title', errors)
  checkString(s.reason, path + '.reason', errors)
  if (typeof s.chartType !== 'string' || !CHART_TYPES.some(t => t.id === s.chartType)) {
    errors.push(path + '.chartType: 不是已知的圖表類型')
  }
  // unit 為選填；必須在 data 的提前 return 之前檢查，才能與其他錯誤一併回報。
  if (s.unit !== undefined) {
    if (typeof s.unit !== 'string') {
      errors.push(path + '.unit: 必須是字串')
    } else if (countChars(s.unit) > UNIT_LIMIT) {
      errors.push(path + '.unit: 不可超過 ' + UNIT_LIMIT + ' 個字')
    }
  }
  if (!Array.isArray(s.data) || s.data.length === 0) {
    errors.push(path + '.data: 必須是非空陣列')
    return
  }
  s.data.forEach((d: unknown, i: number) => {
    const p = path + '.data[' + i + ']'
    if (!isRecord(d)) {
      errors.push(p + ': 必須是物件')
      return
    }
    checkString(d.label, p + '.label', errors)
    if (typeof d.value !== 'number' || !Number.isFinite(d.value)) {
      errors.push(p + '.value: 必須是有限數字')
    }
  })
}

/** 驗證分析結果；不丟例外，錯誤訊息含欄位路徑。 */
export function validateAnalysisResult(input: unknown): ValidationResult {
  if (!isRecord(input)) return { ok: false, errors: ['input: 必須是物件'] }
  const segments = input.segments
  if (!Array.isArray(segments)) return { ok: false, errors: ['segments: 必須是陣列'] }
  if (segments.length === 0) return { ok: false, errors: ['segments: 不可為空陣列'] }

  const errors: string[] = []
  const segmentIds = new Set<string>()
  const suggestionIds = new Set<string>()
  segments.forEach((seg: unknown, i: number) => {
    const p = 'segments[' + i + ']'
    if (!isRecord(seg)) {
      errors.push(p + ': 必須是物件')
      return
    }
    if (checkString(seg.id, p + '.id', errors)) {
      if (segmentIds.has(seg.id as string)) errors.push(p + '.id: id 重複')
      segmentIds.add(seg.id as string)
    }
    checkString(seg.text, p + '.text', errors)
    checkNumbers(seg.numbers, seg.text, p + '.numbers', errors)
    if (!Array.isArray(seg.suggestions) || seg.suggestions.length === 0) {
      errors.push(p + '.suggestions: 必須是非空陣列')
    } else {
      seg.suggestions.forEach((s: unknown, j: number) => {
        checkSuggestion(s, p + '.suggestions[' + j + ']', suggestionIds, errors)
      })
    }
  })
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, value: input as unknown as AnalysisResult }
}

// ---- 示範分析（ROADMAP 第 1 項：固定資料，不呼叫 AI）----

type Part = string | { mark: string }

function buildSegment(id: string, parts: Part[], suggestions: Suggestion[]): Segment {
  let text = ''
  const numbers: MarkedNumber[] = []
  for (const part of parts) {
    if (typeof part === 'string') {
      text += part
    } else {
      const start = text.length
      text += part.mark
      numbers.push({ text: part.mark, start, end: text.length })
    }
  }
  return { id, text, numbers, suggestions }
}

function points(labels: string[], values: number[]): DataPoint[] {
  return labels.map((label, i) => ({ label, value: values[i] }))
}

function buildDemo(): AnalysisResult {
  const topics = ['情緒覺察', '語用溝通', '人際界線', '學校適應']
  const quarters = ['第一季', '第二季', '第三季', '第四季']
  const people = points(topics, [1240, 980, 850, 1120])
  const rates = points(topics, [86, 78, 82, 91])
  const visits = points(quarters, [3200, 4150, 5400, 6850])
  const copy = (d: DataPoint[]): DataPoint[] => d.map(p => ({ ...p }))
  return {
    segments: [
      buildSegment(
        'seg-1',
        [
          '2026 年兒童社會情緒學習平台各主題參與人數：',
          { mark: '情緒覺察 1,240 人' }, '、',
          { mark: '語用溝通 980 人' }, '、',
          { mark: '人際界線 850 人' }, '、',
          { mark: '學校適應 1,120 人' }, '。',
        ],
        [
          { id: 'sug-1-1', title: '各主題參與人數統計', chartType: 'bar', reason: '直覺比較四主題人數落差', data: copy(people), unit: '人' },
          { id: 'sug-1-2', title: '各主題參與人數佔比', chartType: 'pie', reason: '呈現總參與人次比例分配', data: copy(people), unit: '人' },
          { id: 'sug-1-3', title: '主題熱度排行榜', chartType: 'hbar', reason: '依人數高低由上而下排序', data: copy(people), unit: '人' },
        ],
      ),
      buildSegment(
        'seg-2',
        [
          '課程完成率表現：情緒覺察 ', { mark: '86%' },
          '、語用溝通 ', { mark: '78%' },
          '、人際界線 ', { mark: '82%' },
          '、學校適應 ', { mark: '91%' }, '。',
        ],
        [
          { id: 'sug-2-1', title: '各主題完成率對比', chartType: 'hbar', reason: '突顯 78% 至 91% 達成率差距', data: copy(rates), unit: '%' },
          { id: 'sug-2-2', title: '能力維度雷達分布', chartType: 'radar', reason: '檢視四項情緒能力均衡度', data: copy(rates), unit: '%' },
        ],
      ),
      buildSegment(
        'seg-3',
        [
          '第一季至第四季平台互動次數：',
          { mark: '3,200 次' }, '、',
          { mark: '4,150 次' }, '、',
          { mark: '5,400 次' }, '、',
          { mark: '6,850 次' }, '。',
        ],
        [
          { id: 'sug-3-1', title: '季度互動成長趨勢', chartType: 'line', reason: '清晰呈現四季持續攀升曲線', data: copy(visits), unit: '次' },
          { id: 'sug-3-2', title: '累計互動量成長', chartType: 'area', reason: '強調互動總量累積規模', data: copy(visits), unit: '次' },
        ],
      ),
    ],
  }
}

/**
 * 示範分析：不論輸入為何，一律回傳同一份固定資料（不分析輸入文字）。
 * 回傳 Promise，之後接真實 AI 時呼叫端不必修改。
 */
export async function analyzeText(_text: string): Promise<AnalysisResult> {
  const result = validateAnalysisResult(buildDemo())
  if (!result.ok) throw new Error('示範分析結果未通過驗證：' + result.errors.join('；'))
  return result.value
}
