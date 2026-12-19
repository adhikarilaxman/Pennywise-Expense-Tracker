import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import User from '../models/User.js';

const sampleEntries = [
  { amount: 4850, category: 'groceries', note: 'Weekly groceries', limit: 9000 },
  { amount: 24000, category: 'rent', note: 'Monthly rent', limit: 25000 },
  { amount: 850, category: 'auto_cab', note: 'Auto and cab rides', limit: 2500 },
  { amount: 399, category: 'mobile_recharge', note: 'Mobile recharge', limit: 600 },
  { amount: 1850, category: 'electricity_bill', note: 'Electricity bill', limit: 3000 },
  { amount: 2100, category: 'upi_transfers', note: 'UPI transfers', limit: 5000 },
  { amount: 1450, category: 'dining', note: 'Dinner with friends', limit: 4000 },
  { amount: 730, category: 'medical', note: 'Pharmacy', limit: 2500 },
  { amount: 8750, category: 'emi', note: 'Monthly EMI', limit: 9000 },
  { amount: 599, category: 'subscriptions', note: 'Streaming subscriptions', limit: 1200 },
  { amount: 2500, category: 'festivals', note: 'Festival shopping', limit: 5000 }
];

const run = async () => {
  const { SEED_EMAIL, SEED_PASSWORD } = process.env;
  if (!SEED_EMAIL || !SEED_PASSWORD) {
    throw new Error('SEED_EMAIL and SEED_PASSWORD must be configured');
  }

  await connectDB();
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);
  const user = await User.findOneAndUpdate(
    { email: SEED_EMAIL.trim().toLowerCase() },
    {
      $set: {
        name: 'India Sample User',
        email: SEED_EMAIL.trim().toLowerCase(),
        passwordHash
      }
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const dateParts = Object.fromEntries(
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
      .formatToParts(new Date())
      .filter(({ type }) => ['year', 'month', 'day'].includes(type))
      .map(({ type, value }) => [type, value])
  );
  const month = `${dateParts.year}-${dateParts.month}`;
  const today = Number(dateParts.day);

  for (const [index, entry] of sampleEntries.entries()) {
    const day = String(Math.min(index + 1, today)).padStart(2, '0');
    const date = new Date(`${month}-${day}T12:00:00+05:30`);
    await Expense.updateOne(
      { user: user._id, note: entry.note, date },
      {
        $set: {
          user: user._id,
          amount: entry.amount,
          currency: 'INR',
          category: entry.category,
          note: entry.note,
          date
        }
      },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    await Budget.findOneAndUpdate(
      { user: user._id, category: entry.category, month },
      {
        $set: {
          user: user._id,
          category: entry.category,
          monthlyLimit: entry.limit,
          currency: 'INR',
          month
        }
      },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  console.log(`Seeded ${sampleEntries.length} INR expenses and budgets for ${month}`);
};

run()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
