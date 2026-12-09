import { useLayoutEffect, useRef } from "react";
import { Charts, disposeChart, prepareChart } from "./engine";
type ChartKind = Exclude<keyof typeof Charts, "ticks" | "fmt">;
export interface ChartProps {
  kind: ChartKind;
  args: unknown[];
  label: string;
}
/** Preserves the MVP SVG drawing and cleans up observers when React unmounts. */
export function Chart({ kind, args, label }: ChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    prepareChart(el);
    const draw = Charts[kind] as (...args: unknown[]) => unknown;
    draw(el, ...args);
    return () => disposeChart(el);
  }, [kind, args]);
  return <div ref={ref} role="img" aria-label={label} />;
}
interface Series {
  name: string;
  values: (number | null)[];
  colour?: string;
  dash?: boolean;
}
export interface LineOptions {
  labels: string[];
  series: Series[];
  height?: number;
  fill?: boolean;
  format?: (value: number) => string;
  [key: string]: unknown;
}
export interface BarOptions {
  labels: string[];
  values: number[];
  height?: number;
  format?: (value: number) => string;
  [key: string]: unknown;
}
export interface RingOptions {
  value: number;
  label: string;
  sub?: string;
  size?: number;
  stroke?: number;
  colour?: string;
}
export const LineChart = ({
  options,
  label = "Վաճառքներ",
}: {
  options: LineOptions;
  label?: string;
}) => <Chart kind="line" args={[options]} label={label} />;
export const BarChart = ({
  options,
  label = "Վաճառքներ",
}: {
  options: BarOptions;
  label?: string;
}) => <Chart kind="bars" args={[options]} label={label} />;
export const RingChart = ({
  options,
  label = "Բաշխում",
}: {
  options: RingOptions;
  label?: string;
}) => <Chart kind="ring" args={[options]} label={label} />;

export const DivergingChart = ({
  options,
  label,
}: {
  options: object;
  label: string;
}) => <Chart kind="diverging" args={[options]} label={label} />;
export const BarListChart = ({
  rows,
  options = {},
  label,
}: {
  rows: unknown[];
  options?: object;
  label: string;
}) => <Chart kind="barList" args={[rows, options]} label={label} />;
export const PlanChart = ({
  rows,
  options = {},
  label,
}: {
  rows: unknown[];
  options?: object;
  label: string;
}) => <Chart kind="plan" args={[rows, options]} label={label} />;
export const BulletChart = ({
  rows,
  options = {},
  label,
}: {
  rows: unknown[];
  options?: object;
  label: string;
}) => <Chart kind="bullet" args={[rows, options]} label={label} />;
export const TimelineChart = ({
  rows,
  kinds = {},
  options = {},
  label,
}: {
  rows: unknown[];
  kinds?: object;
  options?: object;
  label: string;
}) => <Chart kind="timeline" args={[rows, kinds, options]} label={label} />;
export const MatrixChart = ({
  rows,
  options = {},
  label,
}: {
  rows: unknown[];
  options?: object;
  label: string;
}) => <Chart kind="matrix" args={[rows, options]} label={label} />;
export const TimeStripChart = ({
  rows,
  options = {},
  label,
}: {
  rows: unknown[];
  options?: object;
  label: string;
}) => <Chart kind="timeStrip" args={[rows, options]} label={label} />;
