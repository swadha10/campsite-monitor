const nodemailer = require("nodemailer");

function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

// Brooks Camp permit alert
function brooksEmailBody(openDates) {
  const rows = openDates
    .slice(0, 5)
    .map((d) => {
      const date = new Date(d.date).toLocaleDateString("en-US", {
        weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
      });
      return `
        <tr>
          <td style="padding:8px 12px;">${date}</td>
          <td style="padding:8px 12px;">${d.remaining} of ${d.total}</td>
          <td style="padding:8px 12px;">
            <a href="${d.bookingUrl}" style="background:#2563eb;color:#fff;padding:6px 14px;border-radius:4px;text-decoration:none;font-weight:bold;">Book Now</a>
          </td>
        </tr>`;
    })
    .join("");

  return `
    <div style="font-family:sans-serif;max-width:600px;margin:auto;">
      <h2 style="color:#1e3a5f;">Brooks Camp Permit Available in July!</h2>
      <p>A permit opened up at <strong>Brooks Camp, Katmai National Park</strong>. Book fast.</p>
      <table style="border-collapse:collapse;width:100%;margin:16px 0;">
        <thead><tr style="background:#f1f5f9;">
          <th style="padding:8px 12px;text-align:left;">Date</th>
          <th style="padding:8px 12px;text-align:left;">Spots Left</th>
          <th style="padding:8px 12px;text-align:left;">Action</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="color:#64748b;font-size:13px;">Group size pre-set to 3. Complete payment manually.</p>
    </div>`;
}

// Elkmont campsite alert
function elkmontEmailBody(results) {
  const rows = results
    .slice(0, 8)
    .map((r) => {
      const checkin = new Date(r.checkin).toLocaleDateString("en-US", {
        weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
      });
      const checkout = new Date(r.checkout).toLocaleDateString("en-US", {
        weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
      });
      return `
        <tr>
          <td style="padding:8px 12px;">${r.type}</td>
          <td style="padding:8px 12px;">Site ${r.site} (${r.loop})</td>
          <td style="padding:8px 12px;">${checkin} → ${checkout}</td>
          <td style="padding:8px 12px;">
            <a href="${r.bookingUrl}" style="background:#16a34a;color:#fff;padding:6px 14px;border-radius:4px;text-decoration:none;font-weight:bold;">Book Now</a>
          </td>
        </tr>`;
    })
    .join("");

  const more = results.length > 8 ? `<p style="color:#64748b;">+${results.length - 8} more options available.</p>` : "";

  return `
    <div style="font-family:sans-serif;max-width:700px;margin:auto;">
      <h2 style="color:#1e3a5f;">Elkmont Campsite Available (May 23 – Jun 5)!</h2>
      <p>A campsite opened at <strong>Elkmont Campground, Great Smoky Mountains</strong>. Book fast.</p>
      <table style="border-collapse:collapse;width:100%;margin:16px 0;">
        <thead><tr style="background:#f1f5f9;">
          <th style="padding:8px 12px;text-align:left;">Stay</th>
          <th style="padding:8px 12px;text-align:left;">Site</th>
          <th style="padding:8px 12px;text-align:left;">Dates</th>
          <th style="padding:8px 12px;text-align:left;">Action</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${more}
      <p style="color:#64748b;font-size:13px;">Complete payment manually on Recreation.gov.</p>
    </div>`;
}

async function sendEmail(openDates, toEmail) {
  await createTransporter().sendMail({
    from: `"Campsite Monitor" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: `Brooks Camp July permit just opened up!`,
    html: brooksEmailBody(openDates),
  });
  console.log(`Brooks Camp email sent to ${toEmail}`);
}

async function sendElkmontEmail(results, toEmail) {
  await createTransporter().sendMail({
    from: `"Campsite Monitor" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: `Elkmont campsite available May 23–Jun 5!`,
    html: elkmontEmailBody(results),
  });
  console.log(`Elkmont email sent to ${toEmail}`);
}

module.exports = { sendEmail, sendElkmontEmail };
