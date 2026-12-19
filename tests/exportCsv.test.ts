import { describe, expect, it } from 'vitest'
import { buildCsv, csvFilename, pngFilename, svgFilename } from '../src/lib/exportCsv'

const BOM = '\uFEFF'
const body = (s: string) => s.slice(1).split('\r\n')

describe('buildCsv', () => {
  it('表頭：無單位與有單位', () => {
    expect(body(buildCsv('t', '', []))[0]).toBe('項目,數值')
    expect(body(buildCsv('t', '萬元', []))[0]).toBe('項目,數值（萬元）')
  })

  it('一般資料列', () => {
    expect(body(buildCsv('t', '', [{ label: '一月', value: 10 }]))[1]).toBe('一月,10')
  })

  it('逗號、雙引號、換行會被雙引號包住', () => {
    const rows = [
      { label: 'a,b', value: 1 },
      { label: 'say "hi"', value: 2 },
      { label: 'x\ny', value: 3 },
      { label: 'x\ry', value: 4 },
    ]
    const csv = buildCsv('t', '', rows)
    expect(csv).toContain('\r\n"a,b",1\r\n')
    expect(csv).toContain('\r\n"say ""hi""",2\r\n')
    expect(csv).toContain('\r\n"x\ny",3\r\n')
    expect(csv).toContain('\r\n"x\ry",4\r\n')
  })

  it('公式前綴', () => {
    for (const [label, out] of [
      ['=SUM(A1)', "'=SUM(A1)"],
      ['+1', "'+1"],
      ['-1', "'-1"],
      ['@x', "'@x"],
    ]) {
      expect(body(buildCsv('t', '', [{ label, value: 1 }]))[1]).toBe(`${out},1`)
    }
  })

  it('先前綴再跳脫', () => {
    expect(body(buildCsv('t', '', [{ label: '=a,b', value: 1 }]))[1]).toBe('"\'=a,b",1')
  })

  it('單位含逗號時表頭被跳脫', () => {
    expect(body(buildCsv('t', 'a,b', []))[0]).toBe('項目,"數值（a,b）"')
    expect(body(buildCsv('t', '=x', []))[0]).toBe('項目,數值（=x）')
  })

  it('數值為原始數字', () => {
    const csv = buildCsv('t', '', [
      { label: 'a', value: 1234567 },
      { label: 'b', value: 0.5 },
      { label: 'c', value: -5 },
      { label: 'd', value: -0 },
    ])
    expect(body(csv).slice(1, 5)).toEqual(['a,1234567', 'b,0.5', 'c,-5', 'd,0'])
  })

  it('BOM 與 CRLF', () => {
    const csv = buildCsv('t', '', [{ label: 'a', value: 1 }])
    expect(csv.startsWith(BOM)).toBe(true)
    expect(csv.endsWith('\r\n')).toBe(true)
    expect(csv.slice(1).replace(/\r\n/g, '')).not.toContain('\n')
  })

  it('空陣列只有 BOM 與表頭', () => {
    expect(buildCsv('t', '', [])).toBe(BOM + '項目,數值\r\n')
  })
})

describe('csvFilename', () => {
  it('一般標題', () => {
    expect(csvFilename('月營收')).toBe('月營收.csv')
  })

  it('空白或只有不安全字元使用預設名稱', () => {
    expect(csvFilename('')).toBe('圖表數據.csv')
    expect(csvFilename('   ')).toBe('圖表數據.csv')
    expect(csvFilename('///')).toBe('圖表數據.csv')
  })

  it('移除不安全字元', () => {
    expect(csvFilename('a/b:c*d?e"f<g>h|i\\j')).toBe('abcdefghij.csv')
  })

  it('移除控制字元', () => {
    expect(csvFilename('a\nb\tc\u0000d\u007Fe')).toBe('abcde.csv')
  })

  it('以 code point 截到 40 字', () => {
    const name = csvFilename('😀'.repeat(50))
    expect(name).toBe('😀'.repeat(40) + '.csv')
    expect(Array.from(name.slice(0, -4))).toHaveLength(40)
  })

  it('去掉結尾句點與空白', () => {
    expect(csvFilename('報表. . ')).toBe('報表.csv')
    expect(csvFilename('...')).toBe('圖表數據.csv')
  })

  it('一律以 .csv 結尾', () => {
    expect(csvFilename('x.csv')).toBe('x.csv.csv')
  })
})

describe('svgFilename', () => {
  it('一般標題', () => {
    expect(svgFilename('月營收')).toBe('月營收.svg')
  })

  it('空字串與只含不安全字元使用預設名稱', () => {
    expect(svgFilename('')).toBe('圖表數據.svg')
    expect(svgFilename('///')).toBe('圖表數據.svg')
    expect(svgFilename('  ')).toBe('圖表數據.svg')
  })

  it('以 code point 截到 40 字', () => {
    const name = svgFilename('😀'.repeat(50))
    expect(name).toBe('😀'.repeat(40) + '.svg')
    expect(Array.from(name.slice(0, -4))).toHaveLength(40)
  })

  it('去掉結尾句點與空白', () => {
    expect(svgFilename('報表. . ')).toBe('報表.svg')
    expect(svgFilename('...')).toBe('圖表數據.svg')
  })
})

describe('pngFilename', () => {
  it('一般標題', () => {
    expect(pngFilename('銷售')).toBe('銷售.png')
  })

  it('空標題使用預設名稱', () => {
    expect(pngFilename('')).toBe('圖表數據.png')
  })

  it('移除不合法字元且副檔名為 .png', () => {
    const name = pngFilename('a/b:c')
    expect(name).toBe('abc.png')
    expect(/[\\/:*?"<>|]/.test(name)).toBe(false)
  })

  it('長標題截斷後仍以 .png 結尾', () => {
    const name = pngFilename('😀'.repeat(50))
    expect(name).toBe('😀'.repeat(40) + '.png')
  })
})
