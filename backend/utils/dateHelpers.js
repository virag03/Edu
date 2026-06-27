const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getDayOfWeekFromDate(dateStr) {
  const d = new Date(`${dateStr}T12:00:00`);
  return WEEKDAYS[d.getDay()];
}

function normalizeTime(timeStr) {
  const t = String(timeStr).trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
  if (/^\d{1}:\d{2}$/.test(t)) return `0${t}:00`;
  return null;
}

function formatDateISO(daysFromNow = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

module.exports = { WEEKDAYS, getDayOfWeekFromDate, normalizeTime, formatDateISO };
