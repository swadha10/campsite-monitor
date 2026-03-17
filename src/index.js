require("dotenv").config();
const cron = require("node-cron");
const { checkAvailability, now } = require("./checker");
const { checkElkmontAvailability } = require("./elkmont-checker");
const { sendEmail, sendElkmontEmail } = require("./notifier");

const TO_EMAIL = process.env.ALERT_EMAIL || "swadha.awasthi@gmail.com";

// Cooldown: don't re-alert for the same key within 2 hours
const alerted = new Map();
const twoHours = 2 * 60 * 60 * 1000;

function shouldAlert(key) {
  const last = alerted.get(key);
  return !last || Date.now() - last > twoHours;
}

// --- Brooks Camp permit monitor ---
async function runBrooksCamp() {
  console.log(`[${now()}] Checking Brooks Camp (permit 249991) for July...`);
  try {
    const openDates = await checkAvailability();
    if (openDates.length === 0) {
      console.log(`[${now()}] Brooks Camp: no availability.`);
      return;
    }
    const newDates = openDates.filter((d) => shouldAlert(`brooks-${d.date}`));
    if (newDates.length === 0) {
      console.log(`[${now()}] Brooks Camp: available but already alerted.`);
      return;
    }
    console.log(`[${now()}] Brooks Camp: FOUND ${newDates.length} date(s)!`);
    await sendEmail(newDates, TO_EMAIL);
    newDates.forEach((d) => alerted.set(`brooks-${d.date}`, Date.now()));
  } catch (err) {
    console.error(`[${now()}] Brooks Camp error:`, err.message);
  }
}

// --- Elkmont campground monitor ---
async function runElkmont() {
  console.log(`[${now()}] Checking Elkmont (232487) for May 23–Jun 5...`);
  try {
    const results = await checkElkmontAvailability();
    if (results.length === 0) {
      console.log(`[${now()}] Elkmont: no availability.`);
      return;
    }
    const newResults = results.filter((r) =>
      shouldAlert(`elkmont-${r.siteId}-${r.checkin}-${r.type}`)
    );
    if (newResults.length === 0) {
      console.log(`[${now()}] Elkmont: available but already alerted.`);
      return;
    }
    console.log(`[${now()}] Elkmont: FOUND ${newResults.length} option(s)!`);
    await sendElkmontEmail(newResults, TO_EMAIL);
    newResults.forEach((r) =>
      alerted.set(`elkmont-${r.siteId}-${r.checkin}-${r.type}`, Date.now())
    );
  } catch (err) {
    console.error(`[${now()}] Elkmont error:`, err.message);
  }
}

// Run both immediately on startup
runBrooksCamp();
runElkmont();

// Then every hour
cron.schedule("0 * * * *", () => {
  runBrooksCamp();
  runElkmont();
});

console.log(`Monitor started. Checking every hour.`);
console.log(`Alerts → ${TO_EMAIL}`);
console.log(`  • Brooks Camp: July 2026 permits`);
console.log(`  • Elkmont: May 23–Jun 5, 2026 (1 or 2 nights)`);
