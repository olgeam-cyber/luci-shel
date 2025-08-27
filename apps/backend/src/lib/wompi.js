
import fetch from 'node-fetch';

const BASE = process.env.WOMPI_BASE_URL || 'https://production.wompi.co';
const W_PRIVATE = process.env.WOMPI_PRIVATE_KEY || '';

export async function createPaymentLink({ amount_in_cents, currency='COP', customer_email, reference, redirect_url }) {
  const res = await fetch(`${BASE}/v1/payment_links`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${W_PRIVATE}`, 'Content-Type':'application/json' },
    body: JSON.stringify({
      name: `Reserva SHEL ${reference}`,
      description: 'Surf House Estilo Libre',
      amount_in_cents,
      currency,
      single_use: true,
      redirect_url,
      customer_email
    })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
