const axios = require("axios");

const CAMPGROUND_ID = "232487";
const CAMPGROUND_URL = `https://www.recreation.gov/camping/campgrounds/${CAMPGROUND_ID}`;
const API_BASE = `https://www.recreation.gov/api/camps/availability/campground/${CAMPGROUND_ID}/month`;

// Monitor May 23 – June 5, 2026
const RANGE_START = new Date("2026-05-23T00:00:00Z");
const RANGE_END = new Date("2026-06-05T00:00:00Z"); // exclusive end (last check-in June 4)

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: "https://www.recreation.gov/",
};

async function fetchMonth(startDate) {
  const url = `${API_BASE}?start_date=${startDate}`;
  const response = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  return response.data?.campsites || {};
}

// Merge two months of availability for each campsite
function mergeMonths(mayData, juneData) {
  const merged = { ...mayData };
  for (const [id, site] of Object.entries(juneData)) {
    if (merged[id]) {
      merged[id].availabilities = {
        ...merged[id].availabilities,
        ...site.availabilities,
      };
    } else {
      merged[id] = site;
    }
  }
  return merged;
}

async function checkElkmontAvailability() {
  const [mayData, juneData] = await Promise.all([
    fetchMonth("2026-05-01T00:00:00.000Z"),
    fetchMonth("2026-06-01T00:00:00.000Z"),
  ]);

  const campsites = mergeMonths(mayData, juneData);
  const results = [];

  for (const [siteId, site] of Object.entries(campsites)) {
    const avail = site.availabilities || {};

    // Build list of available dates in our range
    const availableDates = [];
    for (const [dateStr, status] of Object.entries(avail)) {
      const date = new Date(dateStr);
      if (date >= RANGE_START && date < RANGE_END && status === "Available") {
        availableDates.push(dateStr);
      }
    }

    if (availableDates.length === 0) continue;

    availableDates.sort();

    // Check for 1-night stays
    for (const dateStr of availableDates) {
      results.push({
        type: "1-night",
        checkin: dateStr,
        checkout: nextDay(dateStr),
        site: site.site,
        loop: site.loop,
        siteId,
        bookingUrl: bookingLink(dateStr, nextDay(dateStr)),
      });
    }

    // Check for 2-night stays (two consecutive available dates)
    for (let i = 0; i < availableDates.length - 1; i++) {
      const night1 = availableDates[i];
      const night2 = availableDates[i + 1];
      if (nextDay(night1) === night2.split("T")[0] + "T00:00:00Z") {
        results.push({
          type: "2-night",
          checkin: night1,
          checkout: nextDay(night2),
          site: site.site,
          loop: site.loop,
          siteId,
          bookingUrl: bookingLink(night1, nextDay(night2)),
        });
      }
    }
  }

  return results;
}

function nextDay(dateStr) {
  const d = new Date(dateStr);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().split("T")[0] + "T00:00:00Z";
}

function bookingLink(checkin, checkout) {
  const cin = checkin.split("T")[0];
  const cout = checkout.split("T")[0];
  return `${CAMPGROUND_URL}/availability?startDate=${cin}&endDate=${cout}`;
}

module.exports = { checkElkmontAvailability };
