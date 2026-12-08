const env = require('../config/env');

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Branded HTML wrapper used for every outgoing email (Member 8). */
function renderEmail({ title, bodyHtml, ctaText, ctaPath, footer }) {
  const link = ctaPath ? `${env.clientUrl}${ctaPath}` : null;
  return `<!doctype html><html><body style="margin:0;background:#f5f5f4;font-family:Segoe UI,Arial,sans-serif;color:#1c1917">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #e7e5e4;border-radius:12px;overflow:hidden">
<tr><td style="background:#123D35;color:#F7F4ED;padding:20px 28px;font-size:20px;font-weight:bold;border-bottom:3px solid #C5A46D">Ruwanara Royal Majestry</td></tr>
<tr><td style="padding:28px"><h2 style="margin:0 0 12px;color:#78521f">${esc(title)}</h2>
<div style="line-height:1.6;font-size:15px">${bodyHtml}</div>
${link ? `<p style="margin:24px 0 0"><a href="${esc(link)}" style="background:#946722;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">${esc(ctaText || 'View details')}</a></p>` : ''}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #e7e5e4;font-size:12px;color:#78716c">${footer || 'This is an automated message from Ruwanara Royal Majestry Hotel.'}</td></tr>
</table></td></tr></table></body></html>`;
}

const messageBody = (message) => `<p>${esc(message)}</p>`;

function renderOfferEmail(offer, firstName) {
  const until = new Date(offer.validTo).toLocaleDateString('en-GB');
  const discount = offer.discountType === 'PERCENTAGE' ? `${Number(offer.discountValue)}% off` : `LKR ${Number(offer.discountValue).toLocaleString('en-LK')} off`;
  const code = offer.promoCode ? `<p>Promo code: <strong style="letter-spacing:1px">${esc(offer.promoCode)}</strong></p>` : '';
  return renderEmail({
    title: offer.title,
    bodyHtml: `<p>Dear ${esc(firstName || 'guest')},</p><p>${esc(offer.description)}</p><p><strong>${discount}</strong> &middot; valid until ${until}</p>${code}`,
    ctaText: 'View offer',
    ctaPath: '/offers',
    footer: 'You receive this email because you opted in to promotional emails. You can turn this off anytime in your profile settings.',
  });
}

module.exports = { renderEmail, messageBody, renderOfferEmail };
