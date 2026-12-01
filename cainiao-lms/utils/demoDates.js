const { readJson, writeJson } = require('./db');
const { dateKey } = require('./date');

// Timestamp fields that belong to the demo timeline. Runtime audit logs are not
// moved, because they record what a person actually did at that moment.
const TIMELINE = {
  'packages.json': ['arrivedAt', 'shelvedAt', 'notifiedAt', 'pickedUpAt'],
  'tracking.json': ['createdAt'],
  'notifications.json': ['createdAt'],
  'exceptions.json': ['createdAt', 'resolvedAt']
};

const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(value) {
  const [year, month, day] = dateKey(value).split('-').map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

/**
 * Keeps the seeded parcel timeline aligned with the day the application is
 * opened, so the seven-day report always has data. Relative order between
 * arrival, shelving, notification, pickup and exception records is preserved.
 * Returns the number of days shifted (0 when already aligned).
 */
function alignDemoDates() {
  const packages = readJson('packages.json');

  if (!Array.isArray(packages) || packages.length === 0) {
    return 0;
  }

  const arrivals = packages
    .map((parcel) => parcel.arrivedAt)
    .filter(Boolean)
    .map(dayNumber);

  if (arrivals.length === 0) {
    return 0;
  }

  const delta = dayNumber(new Date()) - Math.max(...arrivals);

  if (!Number.isFinite(delta) || delta === 0) {
    return 0;
  }

  const shift = delta * DAY_MS;

  Object.entries(TIMELINE).forEach(([name, fields]) => {
    const rows = readJson(name);
    let changed = false;

    rows.forEach((row) => {
      fields.forEach((field) => {
        const value = row[field];

        if (!value) {
          return;
        }

        row[field] = new Date(new Date(value).getTime() + shift).toISOString();
        changed = true;
      });
    });

    if (changed) {
      writeJson(name, rows);
    }
  });

  console.log(`[demo] Seed timeline shifted by ${delta} day(s) to match ${dateKey(new Date())}.`);
  return delta;
}

module.exports = { alignDemoDates };
