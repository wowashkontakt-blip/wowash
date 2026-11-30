export const pinColors = ["#4c1d95", "#2563eb", "#0891b2", "#6d28d9", "#0369a1", "#0f766e"] as const;

export function pinColor(index: number) {
  return pinColors[index % pinColors.length];
}
