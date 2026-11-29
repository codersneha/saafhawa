/**
 * Accessible 24-hour PM2.5 bar chart coloured by CPCB category, with a caption naming the cleanest
 * and worst hours and the same data as a table for screen readers.
 */
import type { ReactElement } from "react";
import { categoryOf, subIndex } from "../../shared/cpcb";
import { formatHour } from "../../shared/forecast";
import { CATEGORY_STYLE } from "../lib/labels";

interface Props {
  hourly: { time: string; pm25: number | null }[];
  bestTime: string;
  worstTime: string;
}

/** One hour with a PM2.5 value. */
interface Point {
  time: string;
  pm25: number;
}

const WIDTH = 720;
const HEIGHT = 200;
const PAD_BOTTOM = 28;
const LABEL_EVERY = 3;
const AXIS_OFFSET = 8;

/** CSS class that highlights the cleanest and the worst hour. */
function markerFor(time: string, best: string, worst: string): string {
  if (time === best) return "best";
  if (time === worst) return "worst";
  return "";
}

/** CPCB category of an hourly PM2.5 value. */
const categoryAt = (pm25: number): ReturnType<typeof categoryOf> =>
  categoryOf(subIndex("pm25", pm25));

/** The bars and hour labels, scaled to the highest value. */
function Bars({
  points,
  bestTime,
  worstTime,
}: Omit<Props, "hourly"> & { points: Point[] }): ReactElement {
  const max = Math.max(...points.map((p) => p.pm25), 1);
  const barWidth = WIDTH / points.length;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-labelledby="chart-caption"
      preserveAspectRatio="none"
    >
      {points.map((p, i) => {
        const h = ((HEIGHT - PAD_BOTTOM) * p.pm25) / max;
        const tone = CATEGORY_STYLE[categoryAt(p.pm25)].tone;
        return (
          <g key={p.time}>
            <rect
              className={`bar tone-${tone} ${markerFor(p.time, bestTime, worstTime)}`}
              x={i * barWidth + 1}
              y={HEIGHT - PAD_BOTTOM - h}
              width={Math.max(barWidth - 2, 1)}
              height={h}
            />
            {i % LABEL_EVERY === 0 && (
              <text
                x={i * barWidth + barWidth / 2}
                y={HEIGHT - AXIS_OFFSET}
                textAnchor="middle"
                className="axis"
              >
                {formatHour(p.time)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The forecast as a collapsible table, for screen readers and anyone who prefers numbers. */
function ForecastTable({ points }: { points: Point[] }): ReactElement {
  return (
    <details>
      <summary>Show forecast as a table</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">PM2.5 (µg/m³)</th>
            <th scope="col">Category</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.time}>
              <td>{formatHour(p.time)}</td>
              <td>{p.pm25}</td>
              <td>{categoryAt(p.pm25)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Bar chart of the next 24 hours of PM2.5, with a data table for screen readers. */
export function ForecastChart({ hourly, bestTime, worstTime }: Props): ReactElement | null {
  const points = hourly.filter((p): p is Point => p.pm25 !== null);
  if (points.length === 0) return null;
  return (
    <figure className="chart">
      <Bars points={points} bestTime={bestTime} worstTime={worstTime} />
      <figcaption id="chart-caption">
        PM2.5 forecast for the next 24 hours (µg/m³). Cleanest: {formatHour(bestTime)}. Worst:{" "}
        {formatHour(worstTime)}. Bar colour follows the CPCB category.
      </figcaption>
      <ForecastTable points={points} />
    </figure>
  );
}
