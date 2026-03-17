require("dotenv").config();
const cron = require("node-cron");
const { checkAvailability, now } = require("./checker");
const { sendEmail } = require("./notifier");

const TO_EMAIL = process.env.ALERT_EMAIL || "swadha.awasthi@gmail.com";

// Cooldown: don't re-alert for the same date within 2 hours
const alerted = new Map(); // dateStr -> timestamp

async function run() {
  console.log(`[${now()}] Checking permit 249991 (Brooks Camp) for July...`);

  try {
    const openDates = await checkAvailability();

    if (openDates.length === 0) {
      console.log(`[${now()}] No availability found.`);
      return;
    }

    // Filter out recently alerted dates
    const twoHours = 2 * 60 * 60 * 1000;
    const newDates = openDates.filter((d) => {
      const lastAlert = alerted.get(d.date);
      return !lastAlert || Date.now() - lastAlert > twoHours;
    });

    if (newDates.length === 0) {
      console.log(
        `[${now()}] ${openDates.length} date(s) available but already alerted recently.`
      );
      return;
    }

    console.log(`[${now()}] FOUND ${newDates.length} available date(s)!`);
    newDates.forEach((d) =>
      console.log(`  ${d.date} — ${d.remaining} remaining`)
    );

    await sendEmail(newDates, TO_EMAIL);

    // Mark as alerted
    newDates.forEach((d) => alerted.set(d.date, Date.now()));
  } catch (err) {
    console.error(`[${now()}] Error:`, err.message);
  }
}

// Run immediately on startup
run();

// Then every hour
cron.schedule("0 * * * *", run);

console.log(`Monitor started. Checking every hour for Brooks Camp July permits.`);
console.log(`Alerts will be sent to ${TO_EMAIL}`);
