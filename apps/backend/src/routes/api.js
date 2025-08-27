import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getAvailability, getRates, createReservation, updateReservation } from '../lib/lobby.js';
import { createPaymentLink } from '../lib/wompi.js';

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadPricing(){
  const p = path.join(__dirname, '..', 'config', 'pricing.json');
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

function daysDiff(a, b){
  const ms = new Date(b).setHours(12,0,0,0) - new Date(a).setHours(12,0,0,0);
  return Math.max(1, Math.round(ms / (1000*60*60*24)));
}

function isHighSeason(date, pricing){
  const m = new Date(date).getMonth()+1; // 1-12
  return (pricing.high_season_months||[]).includes(m);
}

function applyMinNights({ checkin, checkout }, pricing){
  const nights = daysDiff(checkin, checkout);
  const high = isHighSeason(checkin, pricing) || isHighSeason(checkout, pricing);
  const minNights = high ? (pricing.rules?.min_nights_high||2) : (pricing.rules?.min_nights_low||1);
  if(nights < minNights){
    const msg = `La estadía mínima es de ${minNights} noche(s) para esas fechas.`;
    const newCheckout = new Date(checkin); newCheckout.setDate(newCheckout.getDate() + minNights);
    return { ok:false, nights, minNights, message: msg, suggested_checkout: newCheckout.toISOString().slice(0,10) };
  }
  return { ok:true, nights };
}

function calcRoomBase({ checkin, checkout, pax=2, room_type='private_double' }, pricing){
  const nights = daysDiff(checkin, checkout);
  const high = isHighSeason(checkin, pricing) || isHighSeason(checkout, pricing);
  const rate = pricing.room_rates[room_type] || pricing.room_rates['private_double'];
  const pricePerNight = high ? rate.high : rate.low;
  if(rate.unit === 'person'){
    return { nights, subtotal: pricePerNight * pax * nights, pricePerNight };
  } else {
    return { nights, subtotal: pricePerNight * nights, pricePerNight };
  }
}

function calcQuoteBreakdown({ checkin, checkout, adults=2, kids=0, room_type='private_double', addons=[], meal_plan='none' }, pricing){
  const base = calcRoomBase({ checkin, checkout, pax: adults + kids, room_type }, pricing);
  let total = base.subtotal;
  const breakdown = {
    room: base.subtotal,
    addons: [],
    meals: 0
  };
  // Addons (adult price; kids discount on addons)
  for(const a of addons){
    const price = pricing.addons[a] || 0;
    const adultsCost = price * adults;
    const kidsDiscountPct = pricing.rules?.child_discount_pct_on_meals_addons || 0;
    const kidsCost = price * kids * (1 - kidsDiscountPct/100);
    const addTotal = adultsCost + kidsCost;
    total += addTotal;
    breakdown.addons.push({ code:a, adultsCost, kidsCost, total:addTotal });
  }
  // Meals per day per person
  const mealPrice = pricing.meal_plans[meal_plan] || 0;
  const adultsMeals = mealPrice * adults * base.nights;
  const kidsDiscountPct = pricing.rules?.child_discount_pct_on_meals_addons || 0;
  const kidsMeals = mealPrice * kids * base.nights * (1 - kidsDiscountPct/100);
  const mealsTotal = adultsMeals + kidsMeals;
  total += mealsTotal;
  breakdown.meals = mealsTotal;
  return { nights: base.nights, pricePerNight: base.pricePerNight, total_cents: total, breakdown };
}

router.get('/availability', async (req, res) => {
  try {
    const { checkin, checkout, pax } = req.query;
    const data = await getAvailability({ checkin, checkout, pax });
    res.json({ ok: true, data });
  } catch (e) {
    res.status(500).json({ ok:false, error: e.message });
  }
});

router.post('/quotes', async (req, res) => {
  try {
    const pricing = loadPricing();
    const { checkin, checkout, adults=2, kids=0, room_type='private_double', addons=[], meal_plan='none' } = req.body;
    const min = applyMinNights({ checkin, checkout }, pricing);
    if(!min.ok) return res.status(400).json({ ok:false, ...min });
    const calc = calcQuoteBreakdown({ checkin, checkout, adults, kids, room_type, addons, meal_plan }, pricing);
    res.json({ ok:true, quote: { checkin, checkout, adults, kids, room_type, nights: calc.nights, addons, meal_plan, total_cents: calc.total_cents, breakdown: calc.breakdown } });
  } catch (e) {
    res.status(500).json({ ok:false, error: e.message });
  }
});

const PLANS = {
  "SURF_2N_PP": {
    name: "Plan Surf 2N (por persona)",
    nights: 2,
    base_room_type: "dorm_bed",
    includes_addons: ["surf_class"],
    meal_plan: "breakfast",
    min_pax: 1
  },
  "WHALES_2N_TI": {
    name: "Plan Ballenas 2N (todo incluido)",
    nights: 2,
    base_room_type: "private_double",
    includes_addons: ["whale","transfer"],
    meal_plan: "full_board",
    min_pax: 2
  },
  "BHM_DEST_2N": {
    name: "Plan Destino Bahía Málaga 2N",
    nights: 2,
    base_room_type: "private_double",
    includes_addons: ["waterfall","natural_pool"],
    meal_plan: "breakfast",
    min_pax: 2
  },
  "MIX_3N": {
    name: "Plan MIX 3N (Surf + Ballenas + Cascadas)",
    nights: 3,
    base_room_type: "private_double",
    includes_addons: ["surf_class","whale","waterfall"],
    meal_plan: "half_board",
    min_pax: 2
  }
};

router.get('/plans', async (req, res) => {
  res.json({ ok:true, plans: Object.entries(PLANS).map(([code,v]) => ({ code, ...v })) });
});

router.post('/quotes/plan', async (req, res) => {
  try {
    const pricing = loadPricing();
    const { plan_code, checkin, adults=2, kids=0 } = req.body;
    const plan = PLANS[plan_code];
    if(!plan) return res.status(400).json({ ok:false, error:"Invalid plan_code" });
    // Build checkout from nights
    const d = new Date(checkin); d.setDate(d.getDate() + plan.nights);
    const checkout = d.toISOString().slice(0,10);
    const min = applyMinNights({ checkin, checkout }, pricing);
    if(!min.ok) return res.status(400).json({ ok:false, ...min });
    const calc = calcQuoteBreakdown({ checkin, checkout, adults, kids, room_type: plan.base_room_type, addons: plan.includes_addons, meal_plan: plan.meal_plan }, pricing);
    res.json({ ok:true, quote: { plan_code, plan_name: plan.name, checkin, checkout, adults, kids, nights: calc.nights, room_type: plan.base_room_type, addons: plan.includes_addons, meal_plan: plan.meal_plan, total_cents: calc.total_cents, breakdown: calc.breakdown } });
  } catch (e) {
    res.status(500).json({ ok:false, error: e.message });
  }
});

router.post('/payments/wompi/link', async (req, res) => {
  try {
    const { amount_cents, email, reference, redirect_url } = req.body;
    const resp = await createPaymentLink({ amount_in_cents: amount_cents, customer_email: email, reference, redirect_url });
    res.json({ ok:true, link: resp });
  } catch (e) {
    res.status(500).json({ ok:false, error: e.message });
  }
});

router.post('/bookings', async (req, res) => {
  try {
    const payload = req.body;
    const booking = await createReservation(payload);
    res.json({ ok:true, booking });
  } catch (e) {
    res.status(500).json({ ok:false, error: e.message });
  }
});

router.post('/bookings/:id/addons', async (req, res) => {
  try {
    const { id } = req.params;
    const { addon, qty = 1, price_cents } = req.body;
    const updated = await updateReservation(id, { addon, qty, price_cents });
    res.json({ ok:true, booking: updated });
  } catch (e) {
    res.status(500).json({ ok:false, error: e.message });
  }
});

router.patch('/bookings/checkin', async (req, res) => {
  try {
    const { bookingId, document, contact } = req.body;
    const updated = await updateReservation(bookingId, { document, contact, checkin_online: true });
    res.json({ ok:true, booking: updated });
  } catch (e) {
    res.status(500).json({ ok:false, error: e.message });
  }
});

export default router;
