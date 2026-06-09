export interface Axis {
  label: string;
  min: number;
  max: number;
  labelNegative?: string;
  labelPositive?: string;
}

export interface DataPoint {
  label: string;
  x: number;
  y: number;
  z: number;
  color: string;
}

export interface Indicator {
  id: string;
  title: string;
  axisX: Axis;
  axisY: Axis;
  axisZ: Axis;
  data: DataPoint[];
}
