export function formatSize(m: number): string {
  if (!m) return "0 m";
  if (m < 1e-6) return `${(m * 1e9).toPrecision(2)} nm`;
  if (m < 1e-3) return `${(m * 1e6).toPrecision(2)} µm`;
  if (m < 1) return `${+(m * 100).toPrecision(3)} cm`;
  if (m < 1000) return `${+m.toPrecision(3)} m`;
  if (m < 1e9) return `${+(m / 1000).toPrecision(3)} km`;
  if (m < 9.46e15) return `${(m / 1000).toExponential(1)} km`;
  return `${(m / 9.46e15).toExponential(1)} light-years`;
}
