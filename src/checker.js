const axios = require("axios");

const PERMIT_ID = "249991";
const PERMIT_URL = `https://www.recreation.gov/permits/${PERMIT_ID}`;
const API_BASE = "https://www.recreation.gov/api/permits";

// July 2026
const TARGET_MONTH_START = "2026-07-01T00:00:00.000Z";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: "https://www.recreation.gov/",
};

async function checkAvailability() {
  const url = `${API_BASE}/${PERMIT_ID}/availability/month?start_date=${TARGET_MONTH_START}`;

  const response = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  const payload = response.data?.payload;

  if (!payload) throw new Error("Unexpected API response shape");

  // Fast path: if next_available_date is outside July, nothing is open
  const nextAvailable = payload.next_available_date;
  if (nextAvailable) {
    const nextDate = new Date(nextAvailable);
    const isInJuly =
      nextDate.getUTCFullYear() === 2026 && nextDate.getUTCMonth() === 6; // month is 0-indexed
    if (!isInJuly) {
      console.log(
        `[${now()}] No July availability. Next available: ${nextAvailable}`
      );
      return [];
    }
  }

  // Scan all divisions for available dates
  const availability = payload.availability || {};
  const openDates = [];

  for (const [divisionId, divisionData] of Object.entries(availability)) {
    const dateAvailability = divisionData.date_availability || {};

    for (const [dateStr, info] of Object.entries(dateAvailability)) {
      if (info.remaining > 0) {
        const date = new Date(dateStr);
        // Only July 2026
        if (
          date.getUTCFullYear() === 2026 &&
          date.getUTCMonth() === 6
        ) {
          openDates.push({
            date: dateStr,
            remaining: info.remaining,
            total: info.total,
            divisionId,
            bookingUrl: `${PERMIT_URL}?date=${dateStr.split("T")[0]}&permitGroupSize=3`,
          });
        }
      }
    }
  }

  return openDates;
}

function now() {
  return new Date().toLocaleString("en-US", { timeZone: "America/Phoenix" });
}

module.exports = { checkAvailability, now };
