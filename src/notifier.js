const nodemailer = require("nodemailer");

function createEmailBody(openDates) {
  const rows = openDates
    .map((d) => {
      const date = new Date(d.date).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
      return `
        <tr>
          <td style="padding:8px 12px;">${date}</td>
          <td style="padding:8px 12px;">${d.remaining} of ${d.total}</td>
          <td style="padding:8px 12px;">
            <a href="${d.bookingUrl}" style="background:#2563eb;color:#fff;padding:6px 14px;border-radius:4px;text-decoration:none;font-weight:bold;">
              Book Now
            </a>
          </td>
        </tr>`;
    })
    .join("");

  return `
    <div style="font-family:sans-serif;max-width:600px;margin:auto;">
      <h2 style="color:#1e3a5f;">🏕️ Brooks Camp Permit Available in July!</h2>
      <p>A campsite opened up at <strong>Brooks Camp, Katmai National Park</strong>. Book fast — these go quickly.</p>
      <table style="border-collapse:collapse;width:100%;margin:16px 0;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 12px;text-align:left;">Date</th>
            <th style="padding:8px 12px;text-align:left;">Spots Left</th>
            <th style="padding:8px 12px;text-align:left;">Action</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="color:#64748b;font-size:13px;">
        Group size pre-set to 3. You'll need to complete payment manually.<br/>
        This alert was sent by your campsite monitor.
      </p>
    </div>`;
}

async function sendEmail(openDates, toEmail) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: `"Campsite Monitor" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: `🏕️ Brooks Camp July permit just opened up!`,
    html: createEmailBody(openDates),
  });

  console.log(`Email sent to ${toEmail}`);
}

module.exports = { sendEmail };
