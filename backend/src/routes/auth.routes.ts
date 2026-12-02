import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { signToken } from '../middleware/auth.js';

export const authRouter = Router();

const staffLoginSchema = z.object({
  email: z.string().email().optional(),
  role: z
    .enum([
      'SUPER_ADMIN',
      'STOREKEEPER',
      'PRODUCTION_SUPERVISOR',
      'ACCOUNTS_ADMIN',
      'POS_CASHIER',
      'CUSTOMER_TABLET',
    ])
    .optional(),
  password: z.string().optional(),
});

authRouter.get('/roles', async (_req, res) => {
  const roles = await prisma.staffUser.findMany({ orderBy: { createdAt: 'asc' } });
  res.json(
    roles.map((r) => ({
      id: r.role,
      label: r.label,
      shortLabel: r.shortLabel,
      personName: r.personName,
      description: r.description,
      email: r.email,
    }))
  );
});

authRouter.post('/login', async (req, res) => {
  const parsed = staffLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid login payload', details: parsed.error.flatten() });
    return;
  }

  const { email, role, password } = parsed.data;
  const user = email
    ? await prisma.staffUser.findUnique({ where: { email: email.toLowerCase() } })
    : role
      ? await prisma.staffUser.findUnique({ where: { role } })
      : null;

  if (!user) {
    res.status(401).json({ error: 'Staff account not found' });
    return;
  }

  // Verify real password if provided and not the demo masked placeholder
  if (password && password !== '••••••••') {
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }
  }

  const token = signToken({
    sub: user.id,
    kind: 'STAFF',
    role: user.role,
    name: user.personName,
  });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      personName: user.personName,
      role: user.role,
      label: user.label,
      shortLabel: user.shortLabel,
    },
  });
});

const sendOtpSchema = z.object({
  name: z.string().trim().min(2),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, '').slice(-10))
    .refine((v) => v.length === 10, '10-digit mobile number required'),
});

authRouter.post('/customer/send-otp', async (req, res) => {
  const parsed = sendOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid phone details' });
    return;
  }

  const { name, phone } = parsed.data;
  const otpCode = String(Math.floor(1000 + Math.random() * 9000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otpSession.create({
    data: { phone, name, otpCode, expiresAt },
  });

  res.json({
    otpSent: true,
    phone,
    name,
    demoOtp: otpCode,
    expiresInSeconds: 600,
  });
});

const verifyOtpSchema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, '').slice(-10))
    .refine((v) => v.length === 10, '10-digit mobile number required'),
  name: z.string().trim().min(2).optional(),
  otp: z.string().trim().length(4),
});

authRouter.post('/customer/verify-otp', async (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid phone and 4-digit OTP are required' });
    return;
  }

  const { phone, otp, name } = parsed.data;
  const latestOtp = await prisma.otpSession.findFirst({
    where: { phone, verified: false },
    orderBy: { createdAt: 'desc' },
  });

  if (!latestOtp || latestOtp.otpCode !== otp || latestOtp.expiresAt < new Date()) {
    res.status(401).json({ error: 'Invalid or expired OTP' });
    return;
  }

  const resolvedName = name?.trim() || latestOtp.name;

  const customer = await prisma.$transaction(async (tx) => {
    await tx.otpSession.update({
      where: { id: latestOtp.id },
      data: { verified: true },
    });

    return tx.customer.upsert({
      where: { phone },
      update: { name: resolvedName, verifiedAt: new Date() },
      create: { phone, name: resolvedName },
    });
  });

  const token = signToken({
    sub: customer.id,
    kind: 'CUSTOMER',
    name: customer.name,
    phone: customer.phone,
  });

  res.json({
    token,
    customer: {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
    },
  });
});

