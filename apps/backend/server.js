import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import apiRoutes from './src/routes/api.js';
import webhookRoutes from './src/routes/webhooks.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '1mb' }));

// Root
app.get('/', (_, res) => res.send('LUCI backend is running. Use /health or /api endpoints.'));

// Healthcheck
app.get('/health', (_, res) => res.json({ ok: true, ts: Date.now() }));

// Routes
app.use('/api', apiRoutes);
app.use('/api/webhooks', webhookRoutes);

// Basic NLU demo for /api/luci/message
app.post('/api/luci/message', (req, res) => {
  const text = (req.body?.text || '').toLowerCase();
  let reply = "Soy LUCI 🤖 de Surf House Estilo Libre. ¿Para qué fechas te gustaría venir y cuántas personas son?";
  if (text.includes('ruta') || text.includes('como llegar') || text.includes('llegar')) {
    reply = "Desde Buenaventura, lancha hacia Ladrilleros/La Barra (mañana y mediodía). Estamos a 7 min de la playa, en medio de la selva. Te puedo enviar el mapa y tips de equipaje.";
  } else if (text.includes('precio') || text.includes('cotiza') || text.includes('cotización')) {
    reply = "Puedo cotizarte ahora mismo. Dime check-in, check-out y # de personas (adultos/niños).";
  } else if (text.includes('pagar') || text.includes('link')) {
    reply = "Cuando me confirmes fechas y personas, te envío un link de pago Wompi para asegurar tu reserva.";
  }
  res.json({ reply });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`LUCI backend running on port ${PORT}`);
});
