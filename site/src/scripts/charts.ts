/** Thin Chart.js wrapper: only the pieces we use are registered (keeps the bundle small). */

import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartDataset,
  type TooltipItem,
} from "chart.js";
import { cssVar } from "./theme";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
);

const nf = new Intl.NumberFormat("en-ZA");

export interface Series {
  label: string;
  data: (number | null)[];
  colorVar: string;
  dashed?: boolean;
}

function base(labels: string[]) {
  const ink2 = cssVar("--ink-2");
  const grid = cssVar("--grid");
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false as const,
    interaction: { mode: "index" as const, intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: TooltipItem<"line" | "bar">) =>
            `${ctx.dataset.label ?? ""}: ${ctx.parsed.y === null ? "no data" : nf.format(ctx.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: cssVar("--axis") },
        ticks: { color: ink2, maxRotation: 0, autoSkip: true, maxTicksLimit: Math.min(10, labels.length) },
      },
      y: {
        beginAtZero: true,
        grid: { color: grid },
        border: { display: false },
        ticks: { color: ink2, callback: (v: string | number) => nf.format(Number(v)) },
      },
    },
  };
}

export function lineChart(canvas: HTMLCanvasElement, labels: string[], series: Series[]): Chart {
  const datasets: ChartDataset<"line">[] = series.map((s) => {
    const color = cssVar(s.colorVar);
    return {
      label: s.label,
      data: s.data,
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2,
      borderDash: s.dashed ? [5, 4] : [],
      pointRadius: 0,
      pointHoverRadius: 5,
      pointHitRadius: 12,
      spanGaps: false,
      tension: 0.2,
    };
  });
  return new Chart(canvas, { type: "line", data: { labels, datasets }, options: base(labels) });
}

export function barChart(canvas: HTMLCanvasElement, labels: string[], s: Series): Chart {
  const color = cssVar(s.colorVar);
  return new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: s.label,
          data: s.data,
          backgroundColor: color,
          borderRadius: 4,
          borderSkipped: "start",
          maxBarThickness: 18,
        },
      ],
    },
    options: base(labels),
  });
}
