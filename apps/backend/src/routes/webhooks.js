
import { Router } from 'express';
import crypto from 'crypto';
import { createReservation } from '../lib/lobby.js';

const router = Router();

// Wompi webhook
router.post('/wompi', async (req, res) => {
  try {
    const signature = req.headers['x-signature'] || '';
    const secret = process.env.WOMPI_EVENT_SECRET || '';
    const payload = JSON.stringify(req.body);
    const computed = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    if (computed !== signature) return res.status(401).send('Invalid signature');

    const event = req.body?.event || {};
    // TODO: guardar/actualizar pago; si aprobado -> mapear y crear reserva en LobbyPMS
    // await createReservation(mappingFromPayment(event));
    res.json({ ok:true });
  } catch (e) {
    res.status(500).json({ ok:false, error:e.message });
  }
});

// Meta webhook verify + inbound
router.get('/meta', (req, res) => {
  const verify_token = process.env.META_VERIFY_TOKEN;
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode && token && mode === 'subscribe' && token === verify_token) {
    return res.status(200).send(challenge);
  }
  return res.status(403).send('Forbidden');
});

router.post('/meta', (req, res) => {
  // TODO: procesar mensajes entrantes y responder vía Graph API
  res.json({ ok:true, received:true });
});

export default router;
