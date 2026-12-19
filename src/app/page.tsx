import { STEPS } from '@/lib/catalog'

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-gutter-xl px-gutter-md py-gutter-lg sm:px-gutter-xl">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div aria-hidden="true" className="h-11 w-11 rounded-full bg-gradient-to-br from-aqua-bright to-mint-bright" />
          <h1 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface">AI 視覺化轉換模組</h1>
        </div>
        <div className="rounded-full bg-gradient-to-r from-aqua-bright to-mint-bright p-0.5">
          <ol aria-label="轉換步驟" className="flex flex-wrap items-center gap-gutter-xs rounded-full bg-light-surface-container-lowest p-gutter-xs">
            {STEPS.map((step, i) => (
              <li
                key={step}
                aria-current={i === 0 ? 'step' : undefined}
                className={
                  'rounded-full px-gutter-md py-gutter-xs text-label-sm ' +
                  (i === 0 ? 'bg-gradient-to-r from-aqua-soft to-mint-soft text-light-on-surface' : 'text-light-on-surface-variant')
                }
              >
                {i + 1}. {step}
              </li>
            ))}
          </ol>
        </div>
      </header>
      <main className="grad-border-white rounded-xl p-gutter-xl">
        <p className="text-title-md">專案骨架已就緒，功能依 ROADMAP 逐項開發。</p>
      </main>
    </div>
  )
}
