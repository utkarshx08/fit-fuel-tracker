/**
 * Date helpers for FitFuel
 */

export function toIsoDate(date = new Date()) {
  if (!date) return new Date().toISOString().split('T')[0];
  const d = new Date(date);
  if (isNaN(d.getTime())) {
    return new Date().toISOString().split('T')[0];
  }
  return d.toISOString().split('T')[0];
}

export function formatDisplayDate(date = new Date()) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(date = new Date()) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getWeekDays(referenceDate = new Date()) {
  const now = new Date(referenceDate);
  const monday = new Date(now);
  const dayIndex = (now.getDay() + 6) % 7; // 0 for Mon, 6 for Sun
  monday.setDate(now.getDate() - dayIndex);
  monday.setHours(0, 0, 0, 0);

  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const fullNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return labels.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      label,
      fullDay: fullNames[i],
      dateStr: toIsoDate(d),
      dateObj: d,
      isToday: toIsoDate(d) === toIsoDate(now),
    };
  });
}

/**
 * Shifts an ISO date string by N days (positive or negative)
 */
export function shiftDate(dateStr, days = 0) {
  const parts = (dateStr || toIsoDate()).split('-');
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

/**
 * Returns a human-friendly label like 'Today', 'Yesterday', 'Tomorrow', or 'Wednesday, Oct 18'
 */
export function getFriendlyDateLabel(dateStr) {
  const today = toIsoDate(new Date());
  const yesterday = shiftDate(today, -1);
  const tomorrow = shiftDate(today, 1);

  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';
  if (dateStr === tomorrow) return 'Tomorrow';
  return formatDisplayDate(dateStr);
}

