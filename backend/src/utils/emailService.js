// Sends the verification email through Resend's REST API (no extra package needed).
// If RESEND_API_KEY is not set, the link is printed to the console so you can test locally.
async function sendVerificationEmail(to, name, link) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`\n[DEV] Verification link for ${to}:\n${link}\n`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'HireTrail <onboarding@resend.dev>',
      to,
      subject: 'Verify your HireTrail account',
      html: `<p>Hi ${name},</p><p>Welcome to HireTrail! Confirm your email to get started:</p>
             <p><a href="${link}">Verify my email</a></p>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend error: ${res.status} ${await res.text()}`);
}

module.exports = { sendVerificationEmail };
