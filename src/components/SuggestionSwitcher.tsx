'use client'

import type { Suggestion } from '@/lib/analysis'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary'

type Props = {
  items: Suggestion[]
  currentId: string
  onSelect: (id: string) => void
}

// 第 4 步切換已選建議。標題以 React 文字節點渲染，不插入 HTML。
export default function SuggestionSwitcher({ items, currentId, onSelect }: Props) {
  return (
    <div className='flex min-w-0 flex-col gap-gutter-sm'>
      <div role='group' aria-label='切換已選建議' className='flex flex-wrap gap-gutter-sm'>
        {items.map(s => {
          const active = s.id === currentId
          return (
            <button
              key={s.id}
              type='button'
              aria-pressed={active}
              onClick={() => onSelect(s.id)}
              className={
                'min-w-0 max-w-full break-words rounded-full px-gutter-md py-gutter-xs text-left text-label-lg text-light-on-surface ' +
                focusRing + ' ' +
                (active ? 'bg-gradient-to-r from-aqua-soft to-mint-soft' : 'hover:bg-aqua-tint')
              }
            >
              {s.title}
            </button>
          )
        })}
      </div>
      <p className='text-label-sm text-light-on-surface-variant'>
        切換建議會以該建議的原始資料重新開始，未保留的編輯內容會消失
      </p>
    </div>
  )
}
