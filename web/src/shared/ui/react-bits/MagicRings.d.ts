import type { ComponentType, CSSProperties } from "react";

interface MagicRingsProps {
  color?: string;
  colorTwo?: string;
  ringCount?: number;
  speed?: number;
  lineThickness?: number;
  glow?: number;
  baseRadius?: number;
  radiusStep?: number;
  expansion?: number;
  tilt?: number;
  opacity?: number;
  clickBurst?: boolean;
  intro?: boolean;
  theme?: "light" | "dark";
  maxDevicePixelRatio?: number;
  className?: string;
  style?: CSSProperties;
}

declare const MagicRings: ComponentType<MagicRingsProps>;
export default MagicRings;
