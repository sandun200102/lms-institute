export const levels = [
  ...Array.from({ length: 11 }, (_, index) => ({
    value: `G${String(index + 1).padStart(2, '0')}`,
    label: `Grade ${index + 1}`,
  })),
  { value: 'OL', label: 'O/L' },
  { value: 'AL', label: 'A/L' },
];

export function levelLabel(level, alYear) {
  if ((!level || level === 'AL') && alYear) return `A/L ${alYear}`;
  return levels.find(({ value }) => value === level)?.label || '—';
}
