import crypto from 'node:crypto'
import { promisify } from 'node:util'
import { getDatabase } from '../config/database.js'
import { HttpError } from '../middleware/errorHandler.js'
import { sendPasswordResetEmail } from './notificationService.js'

const scryptAsync = promisify(crypto.scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: crypto.ScryptOptions,
) => Promise<Buffer>

// scrypt parameters (OWASP-recommended interactive-login range).
const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const SCRYPT_KEYLEN = 64

export const MIN_PASSWORD_LENGTH = 8

/**
 * Hash a password with scrypt and a fresh per-user salt.
 * Stored format: scrypt$N$r$p$saltBase64$hashBase64
 * (fits the existing passwordHash column; no schema change needed).
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16)
  const derived = await scryptAsync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  })
  return [
    'scrypt',
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString('base64'),
    derived.toString('base64'),
  ].join('$')
}

function legacyHashPassword(password: string): string {
  return crypto.createHash('sha256').update(`hpt_salt_${password}`).digest('hex')
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)
}

/**
 * Verify a password against a stored hash. Supports the new scrypt format
 * and the legacy fast SHA-256 format so existing customers can still sign in;
 * callers rehash legacy hashes after a successful login.
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$')
    if (parts.length !== 6) return { valid: false, needsRehash: false }
    const [, nRaw, rRaw, pRaw, saltB64, hashB64] = parts
    const expected = Buffer.from(hashB64, 'base64')
    if (expected.length === 0) return { valid: false, needsRehash: false }
    try {
      const derived = await scryptAsync(
        password,
        Buffer.from(saltB64, 'base64'),
        expected.length,
        { N: Number(nRaw), r: Number(rRaw), p: Number(pRaw) },
      )
      const valid =
        derived.length === expected.length &&
        crypto.timingSafeEqual(derived, expected)
      return { valid, needsRehash: false }
    } catch {
      return { valid: false, needsRehash: false }
    }
  }

  // Legacy SHA-256 with a fixed salt prefix.
  const valid = safeEqual(legacyHashPassword(password), storedHash)
  return { valid, needsRehash: valid }
}

function publicUser(user: any) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
  }
}

function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export async function registerCustomer(input: {
  email: string
  password: string
  name?: string
  phone?: string
}) {
  const database = getDatabase()
  const email = normalizeEmail(input?.email)

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'A valid email address is required.')
  }

  if (!input?.password || input.password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(
      400,
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    )
  }

  const existing = await database.user.findUnique({ where: { email } })
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists.')
  }

  const passwordHash = await hashPassword(input.password)
  const user = await database.user.create({
    data: {
      email,
      name: input.name?.trim() || null,
      phone: input.phone?.trim() || null,
      passwordHash,
      role: 'CUSTOMER',
    },
  })

  return publicUser(user)
}

export async function loginCustomer(input: { email: string; password: string }) {
  const database = getDatabase()
  const email = normalizeEmail(input?.email)
  const password = typeof input?.password === 'string' ? input.password : ''

  if (!email || !password) {
    throw new HttpError(400, 'Email and password are required.')
  }

  const user = await database.user.findUnique({ where: { email } })
  if (!user || !user.passwordHash) {
    // Spend comparable time hashing so response timing does not reveal
    // whether the account exists.
    await hashPassword(password).catch(() => undefined)
    throw new HttpError(401, 'Invalid email or password.')
  }

  const { valid, needsRehash } = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    throw new HttpError(401, 'Invalid email or password.')
  }

  if (needsRehash) {
    // Transparent upgrade from legacy SHA-256 to scrypt.
    const upgraded = await hashPassword(password)
    await database.user
      .update({ where: { id: user.id }, data: { passwordHash: upgraded } })
      .catch((err: unknown) =>
        console.error('[Auth] Password rehash failed:', err),
      )
  }

  return publicUser(user)
}

export async function getCustomerProfile(userId: string) {
  const database = getDatabase()
  const user = await database.user.findUnique({
    where: { id: userId },
    include: { addresses: true },
  })

  if (!user) throw new HttpError(404, 'User not found.')

  return {
    ...publicUser(user),
    addresses: user.addresses || [],
  }
}

export async function updateCustomerProfile(
  userId: string,
  input: { name?: string; phone?: string },
) {
  const database = getDatabase()
  const user = await database.user.update({
    where: { id: userId },
    data: {
      name: input.name !== undefined ? input.name.trim() : undefined,
      phone: input.phone !== undefined ? input.phone.trim() : undefined,
    },
  })

  return publicUser(user)
}

const RESET_GENERIC_MESSAGE =
  'If an account exists with this email, a password reset link has been sent.'

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export async function requestPasswordReset(email: string) {
  const database = getDatabase()
  const normalized = normalizeEmail(email)
  const user = normalized
    ? await database.user.findUnique({ where: { email: normalized } })
    : null

  if (user) {
    const token = crypto.randomBytes(32).toString('hex')
    const expiry = new Date(Date.now() + 3600 * 1000)

    // Only the hash is stored, so a database leak does not hand out
    // usable reset tokens. The raw token leaves only by email.
    await database.user.update({
      where: { id: user.id },
      data: { resetToken: hashResetToken(token), resetTokenExpiry: expiry },
    })

    const frontendUrl = (
      process.env.FRONTEND_URL?.split(',')[0]?.trim() ||
      'https://her-pretty-things.vercel.app'
    ).replace(/\/$/, '')
    const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`

    // Fire-and-forget; the response stays identical either way so callers
    // cannot probe which emails have accounts.
    sendPasswordResetEmail(user.email, resetUrl).catch((err: unknown) =>
      console.error('[Auth] Password reset email failed:', err),
    )
  }

  return { success: true, message: RESET_GENERIC_MESSAGE }
}

export async function resetPassword(token: string, newPassword: string) {
  const database = getDatabase()
  if (!token || !newPassword || newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(
      400,
      `Invalid token or password too short (min ${MIN_PASSWORD_LENGTH} characters).`,
    )
  }

  const user = await database.user.findFirst({
    where: { resetToken: hashResetToken(token) },
  })

  if (
    !user ||
    !user.resetTokenExpiry ||
    new Date(user.resetTokenExpiry).getTime() <= Date.now()
  ) {
    throw new HttpError(400, 'Invalid or expired password reset token.')
  }

  const passwordHash = await hashPassword(newPassword)
  await database.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpiry: null,
    },
  })

  return { success: true, message: 'Password has been reset successfully.' }
}
