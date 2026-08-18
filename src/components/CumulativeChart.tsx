import { formatAmount } from '../utils/format'
import type { CumulativePoint } from '../utils/statistics'
import './CumulativeChart.css'

interface CumulativeChartProps {
  points: CumulativePoint[]
  /** Currency label used for the axis figures. */
  currency: string | null
}

// Fixed viewBox units. The SVG scales to the container width.
const WIDTH = 320
const HEIGHT = 150
const LEFT = 48
const RIGHT = 314
const TOP = 12
const BOTTOM = 116
const LABEL_ROW = 134

/**
 * A single cumulative profit/loss line for one currency.
 *
 * Deliberately hand-rolled rather than pulled from a chart library: this is one
 * polyline, a baseline and four labels, and it keeps the bundle small for a
 * phone-installed app.
 */
function CumulativeChart({ points, currency }: CumulativeChartProps) {
  const values = points
    .map((point) => point.value)
    .filter((value) => Number.isFinite(value))

  if (values.length === 0) return null

  // Always include zero so the baseline is meaningful.
  let min = Math.min(0, ...values)
  let max = Math.max(0, ...values)
  if (min === max) {
    // A flat all-zero series would otherwise divide by zero.
    min -= 1
    max += 1
  }

  const scaleY = (value: number) =>
    BOTTOM - ((value - min) / (max - min)) * (BOTTOM - TOP)

  const scaleX = (index: number) =>
    values.length === 1
      ? (LEFT + RIGHT) / 2
      : LEFT + (index / (values.length - 1)) * (RIGHT - LEFT)

  const coordinates = values.map((value, index) => ({
    x: scaleX(index),
    y: scaleY(value),
  }))

  const zeroY = scaleY(0)
  const showZeroLabel = min < 0 && max > 0
  const first = points[0]
  const last = points[points.length - 1]

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`Cumulative result, ending at ${formatAmount(
        last.value,
        currency,
        { signed: true },
      )}`}
    >
      <line
        className="chart-axis"
        x1={LEFT}
        y1={TOP}
        x2={LEFT}
        y2={BOTTOM}
      />
      <line
        className="chart-zero"
        x1={LEFT}
        y1={zeroY}
        x2={RIGHT}
        y2={zeroY}
      />

      {coordinates.length > 1 && (
        <polyline
          className="chart-line"
          points={coordinates.map(({ x, y }) => `${x},${y}`).join(' ')}
        />
      )}

      {coordinates.length <= 24 &&
        coordinates.map(({ x, y }, index) => (
          <circle className="chart-dot" key={index} cx={x} cy={y} r={2.5} />
        ))}

      <text className="chart-label chart-label-right" x={LEFT - 6} y={TOP + 4}>
        {formatAmount(max, null)}
      </text>
      <text
        className="chart-label chart-label-right"
        x={LEFT - 6}
        y={BOTTOM + 3}
      >
        {formatAmount(min, null)}
      </text>
      {showZeroLabel && (
        <text
          className="chart-label chart-label-right"
          x={LEFT - 6}
          y={zeroY + 3}
        >
          0
        </text>
      )}

      <text className="chart-label" x={LEFT} y={LABEL_ROW}>
        {first.label}
      </text>
      {points.length > 1 && (
        <text
          className="chart-label chart-label-right"
          x={RIGHT}
          y={LABEL_ROW}
        >
          {last.label}
        </text>
      )}
    </svg>
  )
}

export default CumulativeChart
