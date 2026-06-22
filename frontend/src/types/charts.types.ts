// ============================================================================
// Common Types
// ============================================================================

export interface ChartMargin {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface AxisConfig<T> {
  dataKey?: keyof T;
  hide?: boolean;
  width?: number;
  orientation?: "left" | "right";
}

export type ChartType = "line" | "pie" | "bar" | "area" | "radar";

// ============================================================================
// Line Chart Types
// ============================================================================

export type LineType =
  | "linear"
  | "monotone"
  | "natural"
  | "step"
  | "stepBefore"
  | "stepAfter";

export interface LineConfig<T> {
  dataKey: keyof T;
  stroke?: string;
  strokeWidth?: number;
  type?: LineType;
  dot?: boolean;
  activeDot?: boolean;
  yAxisId?: "left" | "right";
  strokeDasharray?: string;
}

export interface DynamicLineChartProps<T extends object> {
  data: T[];
  lines: LineConfig<T>[];
  xAxis?: AxisConfig<T>;
  yAxisLeft?: AxisConfig<T>;
  yAxisRight?: AxisConfig<T>;
  showGrid?: boolean;
  showTooltip?: boolean;
  showLegend?: boolean;
  margin?: ChartMargin;
  height?: number;
  width?: number | string;
  aspectRatio?: number;
  sparkline?: boolean;
}

// ============================================================================
// Pie Chart Types
// ============================================================================

export type PieChartVariant = "default" | "donut";

export interface PieSegmentConfig<T> {
  dataKey: keyof T;
  nameKey?: keyof T;
  fill?: string;
}

export interface DynamicPieChartProps<T extends object> {
  data: T[];
  segments: PieSegmentConfig<T>[];
  variant?: PieChartVariant;
  innerRadius?: number;
  outerRadius?: number;
  showLabels?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  colors?: string[];
  height?: number;
  width?: number | string;
  aspectRatio?: number;
}

// ============================================================================
// Bar Chart Types
// ============================================================================

export type BarChartVariant = "default" | "stacked" | "grouped";
export type BarOrientation = "vertical" | "horizontal";

export interface BarConfig<T> {
  dataKey: keyof T;
  fill?: string;
  stackId?: string;
  radius?: number | [number, number, number, number];
}

export interface DynamicBarChartProps<T extends object> {
  data: T[];
  bars: BarConfig<T>[];
  xAxis?: AxisConfig<T>;
  yAxisLeft?: AxisConfig<T>;
  yAxisRight?: AxisConfig<T>;
  variant?: BarChartVariant;
  orientation?: BarOrientation;
  showGrid?: boolean;
  showTooltip?: boolean;
  showLegend?: boolean;
  margin?: ChartMargin;
  height?: number;
  width?: number | string;
  aspectRatio?: number;
}

// ============================================================================
// Area Chart Types
// ============================================================================

export type AreaChartVariant = "default" | "stacked";
export type AreaType = LineType;

export interface AreaConfig<T> {
  dataKey: keyof T;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  type?: AreaType;
  fillOpacity?: number;
  stackId?: string;
}

export interface DynamicAreaChartProps<T extends object> {
  data: T[];
  areas: AreaConfig<T>[];
  xAxis?: AxisConfig<T>;
  yAxisLeft?: AxisConfig<T>;
  yAxisRight?: AxisConfig<T>;
  variant?: AreaChartVariant;
  showGrid?: boolean;
  showTooltip?: boolean;
  showLegend?: boolean;
  margin?: ChartMargin;
  height?: number;
  width?: number | string;
  aspectRatio?: number;
}

// ============================================================================
// Radar Chart Types
// ============================================================================

export interface RadarConfig<T> {
  dataKey: keyof T;
  stroke?: string;
  fill?: string;
  fillOpacity?: number;
}

export interface DynamicRadarChartProps<T extends object> {
  data: T[];
  metrics: RadarConfig<T>[];
  polarAngleAxis?: {
    dataKey: keyof T;
  };
  showGrid?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  height?: number;
  width?: number | string;
  aspectRatio?: number;
}

// ============================================================================
// Unified Chart Props (Secondary Abstraction Layer)
// ============================================================================

export type UnifiedChartProps<T extends object> =
  | ({ chartType: "line" } & DynamicLineChartProps<T>)
  | ({ chartType: "pie" } & DynamicPieChartProps<T>)
  | ({ chartType: "bar" } & DynamicBarChartProps<T>)
  | ({ chartType: "area" } & DynamicAreaChartProps<T>)
  | ({ chartType: "radar" } & DynamicRadarChartProps<T>);

// ============================================================================
// Secondary Component Types (Simplified Variant Props)
// ============================================================================

// Standardized data format for secondary components
export interface StandardChartData {
  [key: string]: string | number;
}

// Common props for all secondary components
interface BaseSecondaryProps {
  data: StandardChartData[];
  height?: number;
  width?: number | string;
}

// Line Chart Variants
export interface SimpleLineChartProps extends BaseSecondaryProps {
  dataKey: string;
  xAxisKey: string;
  color?: string;
}

export interface MultiLineChartProps extends BaseSecondaryProps {
  dataKeys: string[];
  xAxisKey: string;
  colors?: string[];
}

export interface TinyLineChartProps {
  data: StandardChartData[];
  dataKey: string;
  color?: string;
  height?: number;
  width?: number | string;
}

// Pie Chart Variants
export interface SimplePieChartProps extends BaseSecondaryProps {
  dataKey: string;
  nameKey: string;
  colors?: string[];
}

export interface DonutChartProps extends BaseSecondaryProps {
  dataKey: string;
  nameKey: string;
  innerRadius?: number;
  colors?: string[];
}

// Bar Chart Variants
export interface SimpleBarChartProps extends BaseSecondaryProps {
  dataKey: string;
  xAxisKey: string;
  color?: string;
}

export interface StackedBarChartProps extends BaseSecondaryProps {
  dataKeys: string[];
  xAxisKey: string;
  colors?: string[];
}

export interface GroupedBarChartProps extends BaseSecondaryProps {
  dataKeys: string[];
  xAxisKey: string;
  colors?: string[];
}

export interface HorizontalBarChartProps extends BaseSecondaryProps {
  dataKey: string;
  xAxisKey: string;
  color?: string;
}

// Area Chart Variants
export interface SimpleAreaChartProps extends BaseSecondaryProps {
  dataKey: string;
  xAxisKey: string;
  color?: string;
  fillOpacity?: number;
}

export interface StackedAreaChartProps extends BaseSecondaryProps {
  dataKeys: string[];
  xAxisKey: string;
  colors?: string[];
}

export interface TinyAreaChartProps {
  data: StandardChartData[];
  dataKey: string;
  color?: string;
  height?: number;
  width?: number | string;
}

// Radar Chart Variants
export interface SimpleRadarChartProps extends BaseSecondaryProps {
  dataKey: string;
  angleKey: string;
  color?: string;
  fillOpacity?: number;
}
