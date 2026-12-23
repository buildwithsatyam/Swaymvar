const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { z } = require('zod');
const { pool } = require('./db');

const app = express();
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.mimetype));
  },
});

const jwtSecret = process.env.JWT_SECRET || 'development-only-change-me';

function signToken(userId) {
  return jwt.sign({ sub: userId }, jwtSecret, { expiresIn: '7d' });
}

function auth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Authentication required' });
  try {
    req.userId = jwt.verify(token, jwtSecret).sub;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'sangam-api' }));

const otpSchema = z.object({
  identifier: z.string().trim().min(1),
  mode: z.enum(['mobile', 'email']),
  intent: z.enum(['login', 'register']),
});

app.post('/api/auth/request-otp', async (req, res, next) => {
  try {
    const parsed = otpSchema.parse(req.body);
    const identifier = parsed.mode === 'mobile'
      ? parsed.identifier.replace(/\D/g, '').slice(-10)
      : parsed.identifier.toLowerCase();
    if (parsed.mode === 'mobile' && !/^\d{10}$/.test(identifier)) {
      return res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
    }
    if (parsed.mode === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
      return res.status(400).json({ error: 'Enter a valid email address' });
    }
    const otp = process.env.DEV_OTP || '123456';
    const otpHash = await bcrypt.hash(otp, 10);
    await pool.query(
      `UPDATE otp_challenges SET consumed_at=NOW() WHERE identifier=$1 AND consumed_at IS NULL`,
      [identifier]
    );
    await pool.query(
      `INSERT INTO otp_challenges(identifier, mode, otp_hash, intent, expires_at)
       VALUES ($1,$2,$3,$4,NOW() + INTERVAL '10 minutes')`,
      [identifier, parsed.mode, otpHash, parsed.intent]
    );
    res.status(201).json({
      ok: true,
      expiresInSeconds: 600,
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues[0]?.message });
    next(error);
  }
});

app.post('/api/auth/verify-otp', async (req, res, next) => {
  try {
    const parsed = z.object({
      identifier: z.string().trim().min(1),
      mode: z.enum(['mobile', 'email']),
      intent: z.enum(['login', 'register']),
      otp: z.string().regex(/^\d{6}$/),
    }).parse(req.body);
    const identifier = parsed.mode === 'mobile'
      ? parsed.identifier.replace(/\D/g, '').slice(-10)
      : parsed.identifier.toLowerCase();
    const challenge = await pool.query(
      `SELECT * FROM otp_challenges
       WHERE identifier=$1 AND mode=$2 AND intent=$3
         AND consumed_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [identifier, parsed.mode, parsed.intent]
    );
    if (!challenge.rows[0]) return res.status(400).json({ error: 'OTP expired or invalid' });
    const valid = await bcrypt.compare(parsed.otp, challenge.rows[0].otp_hash);
    if (!valid) return res.status(400).json({ error: 'Incorrect OTP' });

    await pool.query(`UPDATE otp_challenges SET consumed_at=NOW() WHERE id=$1`, [challenge.rows[0].id]);
    const identifierColumn = parsed.mode === 'mobile' ? 'mobile' : 'email';
    let user = await pool.query(`SELECT * FROM users WHERE ${identifierColumn}=$1`, [identifier]);
    if (!user.rows[0]) {
      if (parsed.intent === 'login') return res.status(404).json({ error: 'Account not found. Create an account first.' });
      user = await pool.query(
        `INSERT INTO users(${identifierColumn}) VALUES ($1) RETURNING *`,
        [identifier]
      );
    }
    res.json({ token: signToken(user.rows[0].id), user: publicUser(user.rows[0]) });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues[0]?.message });
    next(error);
  }
});

function publicUser(row) {
  const profile = row.profile || {};
  return {
    id: row.id,
    mobile: row.mobile || undefined,
    email: row.email || undefined,
    accountStatus: row.account_status,
    profileState: row.profile_state,
    verificationStatus: row.verification_status,
    ageVerified: row.age_verified,
    createdAt: row.created_at,
    ...profile,
  };
}

app.get('/api/me', auth, async (req, res, next) => {
  try {
    const result = await pool.query(`SELECT * FROM users WHERE id=$1`, [req.userId]);
    if (!result.rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json(publicUser(result.rows[0]));
  } catch (error) { next(error); }
});

app.patch('/api/me', auth, async (req, res, next) => {
  try {
    const forbidden = ['id', 'accountStatus', 'profileState', 'verificationStatus', 'ageVerified', 'mobile', 'email'];
    const patch = { ...req.body };
    for (const key of forbidden) delete patch[key];
    const result = await pool.query(
      `UPDATE users SET profile=profile || $2::jsonb, updated_at=NOW() WHERE id=$1
       RETURNING *`,
      [req.userId, JSON.stringify(patch)]
    );
    res.json(publicUser(result.rows[0]));
  } catch (error) { next(error); }
});

app.post('/api/me/onboarding', auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE users
       SET profile=profile || $2::jsonb,
           account_status='onboarding',
           profile_state='draft',
           updated_at=NOW()
       WHERE id=$1 RETURNING *`,
      [req.userId, JSON.stringify(req.body)]
    );
    res.json(publicUser(result.rows[0]));
  } catch (error) { next(error); }
});

app.post('/api/me/verification', auth, async (req, res, next) => {
  try {
    const body = z.object({
      aadhaarFileName: z.string(),
      biodataFileName: z.string(),
    }).parse(req.body);
    const result = await pool.query(
      `UPDATE users
       SET profile=profile || $2::jsonb,
           account_status='pending_verification',
           profile_state='pending_verification',
           verification_status='submitted',
           updated_at=NOW()
       WHERE id=$1 RETURNING *`,
      [req.userId, JSON.stringify({ ...body, consentAccepted: true })]
    );
    res.json(publicUser(result.rows[0]));
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues[0]?.message });
    next(error);
  }
});

app.get('/api/profiles', auth, async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 100);
    const result = await pool.query(
      `SELECT id,mobile,email,account_status,profile_state,verification_status,
              age_verified,profile,created_at
       FROM users
       WHERE id<>$1 AND profile_state='live' AND age_verified=true
       ORDER BY created_at DESC LIMIT $2`,
      [req.userId, limit]
    );
    res.json(result.rows.map(publicUser));
  } catch (error) { next(error); }
});

app.post('/api/interests', auth, async (req, res, next) => {
  try {
    const body = z.object({ toUserId: z.string().uuid(), note: z.string().max(150).optional() }).parse(req.body);
    const result = await pool.query(
      `INSERT INTO interests(from_user_id,to_user_id,note)
       VALUES($1,$2,$3)
       ON CONFLICT(from_user_id,to_user_id) DO UPDATE SET
         note=COALESCE(EXCLUDED.note, interests.note),
         status='pending',
         updated_at=NOW()
       RETURNING *`,
      [req.userId, body.toUserId, body.note || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues[0]?.message });
    next(error);
  }
});

app.get('/api/interests', auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM interests WHERE from_user_id=$1 OR to_user_id=$1 ORDER BY created_at DESC`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (error) { next(error); }
});

app.post('/api/uploads', auth, upload.array('files', 6), (req, res) => {
  const files = (req.files || []).map((file) => ({
    name: file.originalname,
    url: `/uploads/${file.filename}`,
  }));
  res.status(201).json({ files });
});

app.post('/api/auth/logout', auth, (_req, res) => res.json({ ok: true }));

app.delete('/api/me', auth, async (req, res, next) => {
  try {
    await pool.query(`DELETE FROM users WHERE id=$1`, [req.userId]);
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.code === '23505') return res.status(409).json({ error: 'Record already exists' });
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
