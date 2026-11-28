/**
 * Vercel Serverless Function: POST /api/order
 * Environment Variables (Vercel Dashboard -> Project Settings -> Environment Variables):
 *   - TELEGRAM_BOT_TOKEN (yoki BOT_TOKEN)
 *   - TELEGRAM_CHAT_ID   (yoki CHAT_ID / ADMIN_ID)
 */
function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatTelegramMessage(order) {
  const lines = [
    `🛍 <b>YANGI BUYURTMA #${escapeHtml(order.orderId)} — Teleshop</b>`,
    `🌐 Til: <b>${escapeHtml((order.lang || 'uz').toUpperCase())}</b>`,
    ``,
    `👤 <b>Mijoz:</b> ${escapeHtml(order.customer?.name)}`,
    `📞 <b>Telefon:</b> ${escapeHtml(order.customer?.phone)}`,
    `📍 <b>Manzil / Izoh:</b> ${escapeHtml(order.customer?.address || 'Kiritilmagan')}`,
    ``,
    `📱 <b>Tanlangan telefonlar:</b>`,
  ];

  (order.items || []).forEach((item, idx) => {
    const subtotal = Number(item.subtotalUsd || item.price * item.qty).toLocaleString('en-US');
    lines.push(
      `${idx + 1}. ${escapeHtml(item.name)} — <b>${Number(item.qty)} dona</b> ($${subtotal})`
    );
  });

  const totalUsd = Number(order.totalUsd || 0).toLocaleString('en-US');
  const totalUzs = Number(order.totalUzs || 0).toLocaleString('ru-RU');

  lines.push(``);
  lines.push(`📦 <b>Jami soni:</b> ${Number(order.totalQty || 0)} dona`);
  lines.push(`💰 <b>Umumiy summa:</b> $${totalUsd} (${totalUzs} so‘m)`);

  return lines.join('\n');
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID || process.env.ADMIN_ID;

  if (!botToken || !chatId) {
    return res.status(500).json({
      ok: false,
      error: 'Telegram environment variables are not configured on Vercel.',
    });
  }

  try {
    const order = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

    if (!order || !order.customer?.name || !order.customer?.phone || !Array.isArray(order.items) || order.items.length === 0) {
      return res.status(400).json({ ok: false, error: 'Invalid order payload' });
    }

    const tgResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: formatTelegramMessage(order),
        parse_mode: 'HTML',
      }),
    });

    const tgData = await tgResponse.json();
    if (!tgResponse.ok || !tgData.ok) {
      return res.status(502).json({
        ok: false,
        error: tgData.description || 'Failed to send message to Telegram',
      });
    }

    return res.status(200).json({ ok: true, orderId: order.orderId });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message || 'Server error' });
  }
};
