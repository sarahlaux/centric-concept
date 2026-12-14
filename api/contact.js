// Vercel serverless function: sends the Centric contact form through Resend.
// Settings come from Vercel environment variables (never put the key in this file):
//   RESEND_API_KEY  required  the API key from resend.com
//   CONTACT_TO      optional  where messages go (default: mail@centricfitnessclub.com)
//   CONTACT_FROM    optional  sender, must use a domain verified in Resend
//                             (default: "Centric Website <onboarding@resend.dev>", Resend's test sender)

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s || '').trim().slice(0, n);

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // Spam trap: real people never fill in the hidden "company" field
  if (body.company) return res.status(200).json({ ok: true });

  const name = clip(body.name, 120);
  const email = clip(body.email, 200);
  const phone = clip(body.phone, 40);
  const heard = clip(body.heard, 80);
  const message = clip(body.message, 5000);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Please add a valid email so we can get back to you.' });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(500).json({ ok: false, error: 'Email is not set up yet.' });

  const rows = [['Name', name], ['Email', email], ['Phone', phone], ['How they heard about us', heard]]
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${k}</td><td style="padding:4px 0"><strong>${esc(v)}</strong></td></tr>`)
    .join('');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
    <h2 style="margin:0 0 12px">New message from the Centric website</h2>
    <table style="border-collapse:collapse">${rows}</table>
    ${message ? `<p style="margin:16px 0 4px;color:#666">Message</p><p style="margin:0;white-space:pre-wrap">${esc(message)}</p>` : ''}
  </div>`;
  const text = [`Name: ${name}`, `Email: ${email}`, `Phone: ${phone}`, `How they heard about us: ${heard}`, '', message].join('\n');

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'Centric Website <onboarding@resend.dev>',
        to: (process.env.CONTACT_TO || 'mail@centricfitnessclub.com').split(',').map((s) => s.trim()),
        reply_to: email,
        subject: `New website message${name ? ` from ${name}` : ''}`,
        html,
        text,
      }),
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return res.status(502).json({ ok: false, error: 'The message could not be sent.' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Resend request failed', err);
    return res.status(502).json({ ok: false, error: 'The message could not be sent.' });
  }
};
