import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button, Card } from '../ui'
import s from './charts.module.css'

export interface BarDatum {
  label: string
  value: number
}

interface Props {
  title: string
  data: BarDatum[]
  /** Label of the measure, used in the tooltip and the table header. */
  valueLabel: string
  horizontal?: boolean
  digits?: number
  height?: number
}

/**
 * One-series bar chart with a hover tooltip and a table view.
 * Kept out of shared/ui on purpose: importing it pulls in Recharts, so pages load it lazily.
 */
export default function BarChartCard({ title, data, valueLabel, horizontal, digits = 0, height = 260 }: Props) {
  const [table, setTable] = useState(false)
  const fmt = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits })
  const tick = { fill: 'var(--muted)', fontSize: 12 }

  return (
    <Card className={s.card}>
      <div className={s.head}>
        <h2>{title}</h2>
        <Button size="small" variant="ghost" onClick={() => setTable(!table)}>{table ? 'Chart' : 'Table'}</Button>
      </div>
      {table ? (
        <div className={s.tableWrap} style={{ maxHeight: height }}>
          <table className={s.table}>
            <thead><tr><th>{horizontal ? 'Item' : 'Group'}</th><th>{valueLabel}</th></tr></thead>
            <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{fmt(d.value)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 0, left: 0 }} barCategoryGap={horizontal ? 3 : '30%'}>
            <CartesianGrid stroke="var(--grid)" vertical={!!horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" tick={tick} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={170} tick={tick} axisLine={false} tickLine={false} interval={0} />
              </>
            ) : (
              <>
                <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={tick} axisLine={false} tickLine={false} width={44} />
              </>
            )}
            <Tooltip
              cursor={{ fill: 'var(--surface-2)' }}
              formatter={(v) => [fmt(Number(v)), valueLabel]}
              contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }}
              labelStyle={{ color: 'var(--text)' }}
            />
            <Bar dataKey="value" name={valueLabel} fill="var(--series-1)" radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={horizontal ? 18 : 48} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  )
}
