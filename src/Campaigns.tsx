import { useState } from 'react'
import type { CrmStageDef, DailyRow, Metrics } from './types'
import {
  aggregate,
  deepStages,
  groupBy,
  stagesByCampaign,
  stagesByCampaignAd,
  type CrmBucket,
  type Index,
} from './lib/data'
import { int, money, moneySmart, pct } from './lib/format'
import { assetUrl, BASIS_LABEL, stageShort, WHATSAPP_HINT, WHATSAPP_ID, WHATSAPP_LABEL } from './config'
import { C, M, WA_COLOR, inkOn, langColor, stageTone, tint } from './theme'
import { Empty, Icon, InfoDot, LangTag, Panel, PanelHead } from './ui'
import type { ScreenProps } from './Shell'

interface Group {
  id: string
  rows: DailyRow[]
  m: Metrics
}
type StageBucket = Map<string, number> | undefined

function rankGroups(rows: DailyRow[], keyFn: (r: DailyRow) => string | undefined): Group[] {
  return [...groupBy(rows, keyFn).entries()]
    .map(([id, rs]) => ({ id, rows: rs, m: aggregate(rs) }))
    .sort((a, b) => b.m.spend - a.m.spend)
}

/**
 * Column geometry. With the deep funnel on, the numbers are wider than the card,
 * so the table scrolls sideways under a sticky name column.
 */
const NAME_MIN = 330
const GAP = 8
function cellsWidth(hasCrm: boolean, stageN: number): number {
  const widths = [96, 52, 68, ...(hasCrm ? [52, 68] : []), ...Array(stageN).fill(90), 60]
  return widths.reduce((a, b) => a + b, 0) + GAP * (widths.length - 1)
}
const ROW_CHROME = 24 + 14 + 12 + 12 + 2 * 30 + 30
// bg-inherit: the sticky cell takes the opaque background of its row, hover and open state included
const STICKY = 'sticky left-0 z-10 bg-inherit self-stretch flex items-center gap-3 flex-1 min-w-0'

function Cells({
  m,
  crm,
  hasCrm,
  stages,
  stageBucket,
  stageCount,
  noSpend = false,
}: {
  m: Metrics
  crm?: CrmBucket
  hasCrm: boolean
  stages: CrmStageDef[]
  stageBucket: StageBucket
  stageCount: number
  noSpend?: boolean
}) {
  const dash = <span className="text-pebble">—</span>
  return (
    <div className="flex shrink-0 items-center gap-2 text-[13.5px] tabular">
      <span className="w-20 text-right font-semibold text-coal sm:w-24">{noSpend ? dash : money(m.spend)}</span>
      <span className="w-[52px] text-right font-semibold text-coal">{noSpend ? dash : int(m.leads)}</span>
      <span className="w-[68px] text-right font-medium text-coal">{noSpend ? dash : moneySmart(m.cpl)}</span>
      {hasCrm && (
        <span className="w-[52px] text-right font-bold" style={{ color: crm?.qual ? M.qual.ink : C.pebble }}>
          {crm ? int(crm.qual) : '—'}
        </span>
      )}
      {hasCrm && (
        <span className="hidden w-[68px] text-right font-semibold text-coal sm:inline">
          {crm?.qual && !noSpend ? moneySmart(m.spend / crm.qual) : '—'}
        </span>
      )}
      {stages.map((d) => {
        const n = stageBucket?.get(d.key) || 0
        const tone = stageTone(d.depth, stageCount)
        return (
          <span key={d.key} className="hidden w-[90px] items-baseline justify-end gap-1.5 lg:flex">
            {stageBucket && n ? (
              <span
                className="inline-grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-semibold"
                style={{ background: tone, color: inkOn(tone) }}
              >
                {int(n)}
              </span>
            ) : (
              <span className="text-pebble">{stageBucket ? '0' : '—'}</span>
            )}
            <span className="text-[11px] font-semibold text-stone">{n && !noSpend ? moneySmart(m.spend / n) : ''}</span>
          </span>
        )
      })}
      <span className="hidden w-[60px] text-right text-stone sm:inline">{noSpend ? '—' : pct(m.ctr)}</span>
    </div>
  )
}

function HeadRow({ hasCrm, stages }: { hasCrm: boolean; stages: CrmStageDef[] }) {
  return (
    <div className="hidden items-center rounded-2xl bg-soft text-[11.5px] font-bold text-stone sm:flex">
      <div className={`${STICKY} py-2.5 pl-3 pr-3`}>
        <span className="w-[14px]" />
        <span>Кампания</span>
      </div>
      <div className="flex shrink-0 items-center gap-2 pr-3">
        <span className="w-20 text-right sm:w-24">Расход</span>
        <span className="w-[52px] text-right">Лиды</span>
        <span className="w-[68px] text-right">CPL</span>
        {hasCrm && <span className="w-[52px] text-right">Квалы</span>}
        {hasCrm && <span className="w-[68px] text-right">CPQL</span>}
        {stages.map((d) => (
          <span key={d.key} className="hidden w-[90px] text-right leading-tight lg:inline" title={d.key}>
            {stageShort(d.key)}
          </span>
        ))}
        <span className="w-[60px] text-right">CTR</span>
      </div>
    </div>
  )
}

function Chevron({ open }: { open: boolean }) {
  return (
    <span
      className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full transition-all duration-200 ${
        open ? 'rotate-90 bg-graphite text-white' : 'bg-soft text-coal'
      }`}
    >
      <Icon name="chevron" size={12} stroke={2.2} />
    </span>
  )
}

export default function Campaigns({ ds, idx, rows, crmRows, filters, basis }: ScreenProps) {
  const [openCamp, setOpenCamp] = useState<string | null>(null)
  const [openAdset, setOpenAdset] = useState<string | null>(null)

  const camps = rankGroups(rows, (r) => idx.adById.get(r.ad_id)?.campaign_id)
  const maxSpend = Math.max(1, ...camps.map((c) => c.m.spend))
  const hasCrm = !!crmRows
  const noMetrics = aggregate([])

  const stages = deepStages(ds, idx, filters, basis)
  const stageCount = ds.crm?.stage_defs?.length || 1
  const stageByCamp = stagesByCampaign(ds, idx, filters, basis)
  const stageByCampAd = stagesByCampaignAd(ds, idx, filters, basis)
  const emptyStages: Map<string, number> = new Map()

  const byCamp = new Map<string, CrmBucket>()
  const byCampAd = new Map<string, CrmBucket>()
  for (const r of crmRows || []) {
    for (const key of [r.campaign_id, r.ad_key ? `${r.campaign_id}|${r.ad_key}` : null]) {
      if (!key) continue
      const target = key === r.campaign_id ? byCamp : byCampAd
      const b = target.get(key) || { leads: 0, qual: 0 }
      b.leads += r.leads
      b.qual += r.qual
      target.set(key, b)
    }
  }

  return (
    <Panel className="p-3 sm:p-4">
      <PanelHead
        className="px-2 pb-3 pt-2 sm:px-3"
        title="Кампании → адсеты → объявления"
        sub={
          'Нажмите на кампанию, чтобы раскрыть её. Сортировка по расходу.' +
          (hasCrm ? ' В выгрузке CRM нет адсета, поэтому квалы на этом уровне — прочерк.' : '') +
          (stages.length ? ` Этапы ${BASIS_LABEL[basis]}.` : '')
        }
      />
      <div className="overflow-x-auto">
        <div
          className="divide-y divide-hair lg:min-w-(--tw)"
          style={{ ['--tw' as string]: `${NAME_MIN + ROW_CHROME + cellsWidth(hasCrm, stages.length)}px` }}
        >
          <HeadRow hasCrm={hasCrm} stages={stages} />
          {camps.map((c) => {
            const camp = idx.campById.get(c.id)
            const open = openCamp === c.id
            const w = (c.m.spend / maxSpend) * 100
            return (
              <div key={c.id} className="bg-card">
                <button
                  onClick={() => {
                    setOpenCamp(open ? null : c.id)
                    setOpenAdset(null)
                  }}
                  aria-expanded={open}
                  className={`flex w-full items-center text-left transition-colors ${open ? 'bg-[#f5f4f0]' : 'bg-card hover:bg-[#f5f4f0]'}`}
                >
                  <div className={`${STICKY} py-3 pl-3 pr-3`}>
                    <div
                      className="absolute inset-y-2 left-1 rounded-full"
                      style={{ width: `${w}%`, background: tint(camp ? langColor(camp.lang) : C.stone, 0.12) }}
                    />
                    <Chevron open={open} />
                    <div className="relative flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate text-[14px] font-bold text-coal" title={camp?.name}>
                        {camp?.name || c.id}
                      </span>
                      {camp && <LangTag lang={camp.lang} />}
                    </div>
                  </div>
                  <div className="pr-3">
                    <Cells
                      m={c.m}
                      crm={byCamp.get(c.id)}
                      hasCrm={hasCrm}
                      stages={stages}
                      stageBucket={stageByCamp.get(c.id) || emptyStages}
                      stageCount={stageCount}
                    />
                  </div>
                </button>

                {open && (
                  <div className="rise pb-2">
                    <AdsetList
                      idx={idx}
                      rows={c.rows}
                      openAdset={openAdset}
                      setOpenAdset={setOpenAdset}
                      byCampAd={byCampAd}
                      hasCrm={hasCrm}
                      stages={stages}
                      stageByCampAd={stageByCampAd}
                      stageCount={stageCount}
                    />
                  </div>
                )}
              </div>
            )
          })}
          {(byCamp.get(WHATSAPP_ID)?.qual || stageByCamp.get(WHATSAPP_ID)) && (
            <div className="flex items-center bg-card">
              <div className={`${STICKY} py-3 pl-3 pr-3`}>
                <span className="w-[22px]" />
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: WA_COLOR }} />
                  <span className="truncate text-[14px] font-semibold text-coal">{WHATSAPP_LABEL}</span>
                  <InfoDot text={WHATSAPP_HINT} />
                </div>
              </div>
              <div className="pr-3">
                <Cells
                  m={noMetrics}
                  crm={byCamp.get(WHATSAPP_ID)}
                  hasCrm={hasCrm}
                  stages={stages}
                  stageBucket={stageByCamp.get(WHATSAPP_ID) || emptyStages}
                  stageCount={stageCount}
                  noSpend
                />
              </div>
            </div>
          )}
          {camps.length === 0 && <Empty>За выбранный период ни одна кампания не открутилась.</Empty>}
        </div>
      </div>
    </Panel>
  )
}

function AdsetList({
  idx,
  rows,
  openAdset,
  setOpenAdset,
  byCampAd,
  hasCrm,
  stages,
  stageByCampAd,
  stageCount,
}: {
  idx: Index
  rows: DailyRow[]
  openAdset: string | null
  setOpenAdset: (v: string | null) => void
  byCampAd: Map<string, CrmBucket>
  hasCrm: boolean
  stages: CrmStageDef[]
  stageByCampAd: Map<string, Map<string, number>>
  stageCount: number
}) {
  const adsets = rankGroups(rows, (r) => idx.adById.get(r.ad_id)?.adset_id)
  return (
    <div className="ml-[22px] space-y-0.5 border-l-[1.5px] border-graphite/20 bg-card pl-3">
      {adsets.map((s) => {
        const adset = idx.adsetById.get(s.id)
        const open = openAdset === s.id
        return (
          <div key={s.id}>
            <button
              onClick={() => setOpenAdset(open ? null : s.id)}
              aria-expanded={open}
              className="flex w-full items-center gap-3 rounded-xl bg-card pr-3 text-left transition-colors hover:bg-[#f5f4f0]"
            >
              <div className={`${STICKY} rounded-l-xl py-2 pl-2`}>
                <Chevron open={open} />
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-coal/80" title={adset?.name}>
                  {adset?.name || s.id}
                </span>
              </div>
              <Cells m={s.m} hasCrm={hasCrm} stages={stages} stageBucket={undefined} stageCount={stageCount} />
            </button>
            {open && (
              <AdList
                idx={idx}
                rows={s.rows}
                byCampAd={byCampAd}
                hasCrm={hasCrm}
                stages={stages}
                stageByCampAd={stageByCampAd}
                stageCount={stageCount}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

function AdList({
  idx,
  rows,
  byCampAd,
  hasCrm,
  stages,
  stageByCampAd,
  stageCount,
}: {
  idx: Index
  rows: DailyRow[]
  byCampAd: Map<string, CrmBucket>
  hasCrm: boolean
  stages: CrmStageDef[]
  stageByCampAd: Map<string, Map<string, number>>
  stageCount: number
}) {
  const ads = rankGroups(rows, (r) => r.ad_id)
  return (
    <div className="ml-[22px] space-y-0.5 border-l-[1.5px] border-graphite/20 bg-card py-1 pl-3">
      {ads.map((a) => {
        const ad = idx.adById.get(a.id)
        const crm = ad ? byCampAd.get(`${ad.campaign_id}|${ad.name}`) : undefined
        return (
          <div key={a.id} className="flex items-center gap-3 bg-card pr-3">
            <div className={`${STICKY} py-1.5 pl-2`}>
              <span className="w-[22px]" />
              {ad?.creative.poster ? (
                <img
                  src={assetUrl(ad.creative.poster)}
                  alt=""
                  className="h-9 w-[20px] shrink-0 rounded-md object-cover"
                  loading="lazy"
                />
              ) : (
                <span className="h-9 w-[20px] shrink-0 rounded-md bg-hair" />
              )}
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-stone" title={ad?.name}>
                {ad?.name || a.id}
              </span>
            </div>
            <Cells
              m={a.m}
              crm={crm}
              hasCrm={hasCrm}
              stages={stages}
              stageBucket={ad ? stageByCampAd.get(`${ad.campaign_id}|${ad.name}`) || new Map() : undefined}
              stageCount={stageCount}
            />
          </div>
        )
      })}
    </div>
  )
}
