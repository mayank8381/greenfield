// Greenfield Manager — WhatsApp backend
const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

const {
  WHATSAPP_TOKEN,
  PHONE_NUMBER_ID,
  VERIFY_TOKEN,
  TEMPLATE_NAME = 'booking_confirmation',
  PORT = 3000
} = process.env;

const GRAPH_URL = `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages`;

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Webhook verified successfully');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

app.post('/webhook', (req, res) => {
  console.log('Incoming webhook event:', JSON.stringify(req.body, null, 2));
  res.sendStatus(200);
});

app.post('/send-confirmation', async (req, res) => {
  const { phone, customerName, groundName, date, time, amount, status } = req.body;
  if (!phone || !customerName) {
    return res.status(400).json({ error: 'phone and customerName are required' });
  }
  let num = String(phone).replace(/\D/g, '');
  if (num.length === 10) num = '91' + num;

  const payload = {
    messaging_product: 'whatsapp',
    to: num,
    type: 'template',
    template: {
      name: TEMPLATE_NAME,
      language: { code: 'en' },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: customerName },
            { type: 'text', text: groundName || '' },
            { type: 'text', text: date || '' },
            { type: 'text', text: time || '' },
            { type: 'text', text: `${amount || 0} (${status || 'due'})` }
          ]
        }
      ]
    }
  };

  try {
    const resp = await fetch(GRAPH_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!resp.ok) {
      console.error('WhatsApp API error:', data);
      return res.status(resp.status).json({ error: data });
    }
    return res.json({ success: true, data });
  } catch (err) {
    console.error('Send failed:', err);
    return res.status(500).json({ error: err.message });
  }
});

app.get('/', (req, res) => res.send('Greenfield Manager WhatsApp backend is running.'));

app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
