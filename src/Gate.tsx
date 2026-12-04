import { useState } from 'react'
import { C } from './theme'

/**
 * Password screen. Same mechanics as the original (the dataset is decrypted in the
 * browser, a wrong password simply fails to decrypt), dressed as the new page:
 * a graphite band with the fog «folder tab» rising into it.
 */
export default function Gate({
  project,
  error,
  onSubmit,
}: {
  project: string
  error: string | null
  onSubmit: (pw: string, remember: boolean) => Promise<boolean>
}) {
  const [pw, setPw] = useState('')
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!pw || busy) return
    setBusy(true)
    await onSubmit(pw, remember)
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen place-items-center bg-desk px-4 py-10">
      <div className="w-full max-w-[420px] overflow-clip rounded-[34px] bg-fog shadow-[0_30px_80px_-40px_rgba(31,31,29,.55)]">
        <div className="relative h-[88px] bg-graphite">
          <div className="absolute bottom-0 left-4 flex h-[60px] items-end rounded-t-[24px] bg-fog pb-1.5 pl-5 pr-2">
            <span className="font-display text-[28px] font-medium leading-none text-coal">Вход</span>
            <svg className="absolute bottom-0 left-full h-[60px] w-[52px]" viewBox="0 0 52 60" preserveAspectRatio="none" aria-hidden>
              <path d="M0 0 C27 0 24 60 52 60 L0 60 Z" fill={C.fog} />
            </svg>
          </div>
          <span className="signal-pulse absolute right-6 top-1/2 h-9 w-9 -translate-y-1/2 rounded-full bg-signal" />
        </div>

        <form onSubmit={submit} className="px-6 pb-7 pt-5">
          <div className="text-[12px] font-medium text-stone">Рекламный дашборд</div>
          <h1 className="font-display text-[30px] font-medium leading-tight text-coal">{project}</h1>
          <p className="mt-1 text-[13px] text-stone">Данные зашифрованы, откроются после ввода пароля.</p>

          <label className="mt-6 block">
            <span className="sr-only">Пароль</span>
            <input
              type="password"
              autoFocus
              autoComplete="current-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Пароль"
              className="h-12 w-full rounded-full bg-paper px-5 text-[15px] text-coal outline-none
                         shadow-[0_8px_20px_-14px_rgba(31,31,29,.6)] placeholder:text-pebble
                         focus:ring-2 focus:ring-graphite"
            />
          </label>

          <label className="mt-4 flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-stone">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 accent-[#393937]"
            />
            Запомнить на этом устройстве
          </label>

          {error && (
            <div className="mt-3 rounded-2xl px-4 py-2.5 text-[13px]" style={{ background: C.ember + '1c', color: '#b4502b' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !pw}
            className="mt-5 h-12 w-full rounded-full bg-graphite text-[15px] font-semibold text-white transition-colors
                       hover:bg-graphite2 disabled:opacity-40"
          >
            {busy ? 'Проверяю пароль…' : 'Открыть дашборд'}
          </button>

          {import.meta.env.DEV && (
            <a
              href="?local"
              className="mt-4 block text-center text-[12px] text-stone underline decoration-hair underline-offset-4 hover:text-coal"
            >
              Открыть на локальных данных (только в режиме разработки)
            </a>
          )}
        </form>
      </div>
    </div>
  )
}
