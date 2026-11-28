/**
 * Netlify Serverless Function: POST /.netlify/functions/order
 * Environment Variables (Netlify Dashboard -> Site Configuration -> Environment Variables):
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

exports.handler = async function (event) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }),
    };
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID || process.env.ADMIN_ID;

  if (!botToken || !chatId) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        ok: false,
        error: 'Telegram environment variables are not configured on Netlify.',
      }),
    };
  }

  try {
    const order = JSON.parse(event.body || '{}');

    if (!order.customer?.name || !order.customer?.phone || !Array.isArray(order.items) || order.items.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ ok: false, error: 'Invalid order payload' }),
      };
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
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({
          ok: false,
          error: tgData.description || 'Failed to send message to Telegram',
        }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, orderId: order.orderId }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ ok: false, error: error.message || 'Server error' }),
    };
  }
};
