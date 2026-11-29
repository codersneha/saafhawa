/**
 * Time formatting for the browser, reusing the shared engine's formatters so server and client
 * agree.
 */
import { formatHour, formatWhen } from "../../shared/forecast";

/** Re-exported so components import all time formatting from one module. */
export { formatWhen };

/** Readable local timestamp such as `28 Nov, 2:30 PM`. */
export function formatObserved(time: string): string {
  const [, month, day] = time.slice(0, 10).split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const minutes = time.slice(14, 16);
  const hour = formatHour(time).replace(" ", `:${minutes} `);
  return `${Number(day)} ${months[Number(month) - 1] ?? ""}, ${hour}`;
}
