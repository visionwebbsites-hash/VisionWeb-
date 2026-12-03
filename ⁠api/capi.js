export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const pixelId = process.env.META_CAPI_PIXEL_ID;
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!pixelId || !token) {
    return res.status(503).json({ error: 'Rastreamento indisponível' });
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [
          {
            event_name: req.body.eventName || 'PageView',
            event_time: Math.floor(Date.now() / 1000),
            action_source: 'website',
            event_source_url: req.body.url,
            user_data: {
              client_ip_address: req.headers['x-forwarded-for'] || '',
              client_user_agent: req.headers['user-agent'] || '',
            },
          },
        ],
      }),
    });

    const data = await response.json();
    return res.status(response.ok ? 200 : response.status).json(data);
  } catch {
    return res.status(500).json({ error: 'Falha ao enviar evento' });
  }
}
