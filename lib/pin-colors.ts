export const pinColors = [
  "#4c1d95",
  "#2563eb",
  "#0891b2",
  "#7c3aed",
  "#0369a1",
  "#0f766e",
  "#6d28d9",
  "#1d4ed8",
  "#0e7490",
  "#5b21b6",
  "#0284c7",
  "#115e59",
] as const;

export function pinColor(index: number) {
  return pinColors[index % pinColors.length];
}
