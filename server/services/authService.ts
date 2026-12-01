import crypto from 'crypto';
import { prisma } from '../prismaClient.js';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  authProvider: string;
  avatarUrl?: string | null;
  createdAt: string;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derivedBuf.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, keyBuf);
}

function sanitizeUser(u: any): PublicUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    authProvider: u.authProvider,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt
  };
}

export class AuthService {
  public static async createSession(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await prisma.session.create({
      data: { token, userId, expiresAt }
    });
    return token;
  }

  public static async register(input: {
    email: string;
    password: string;
    name: string;
  }): Promise<{ user: PublicUser; token: string; isNewUser: boolean }> {
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    const name = String(input.name || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const err: any = new Error('Please enter a valid email address.');
      err.statusCode = 400;
      throw err;
    }
    if (password.length < 6) {
      const err: any = new Error('Password must be at least 6 characters long.');
      err.statusCode = 400;
      throw err;
    }
    if (name.length < 2) {
      const err: any = new Error('Please enter your name (at least 2 characters).');
      err.statusCode = 400;
      throw err;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      const err: any = new Error('An account with this email already exists.');
      err.statusCode = 409;
      throw err;
    }

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: hashPassword(password),
        authProvider: 'local'
      }
    });

    const token = await this.createSession(user.id);
    return { user: sanitizeUser(user), token, isNewUser: true };
  }

  public static async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: PublicUser; token: string }> {
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      const err: any = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    const token = await this.createSession(user.id);
    return { user: sanitizeUser(user), token };
  }

  public static async loginWithGoogle(idToken: string): Promise<{
    user: PublicUser;
    token: string;
    isNewUser: boolean;
  }> {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      const err: any = new Error(
        'Google Sign-In is not configured on this server (missing GOOGLE_CLIENT_ID in .env).'
      );
      err.statusCode = 428;
      err.code = 'PROVIDER_NOT_CONFIGURED';
      throw err;
    }

    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    const info = await res.json().catch(() => ({}));
    if (!res.ok || info.aud !== clientId || info.email_verified !== 'true') {
      const err: any = new Error('Invalid or expired Google sign-in token.');
      err.statusCode = 401;
      throw err;
    }

    const email = String(info.email).toLowerCase();
    let user = await prisma.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = await prisma.user.create({
        data: {
          email,
          name: info.name || email.split('@')[0],
          authProvider: 'google',
          avatarUrl: info.picture || null
        }
      });
    }

    const token = await this.createSession(user.id);
    return { user: sanitizeUser(user), token, isNewUser };
  }

  public static async getUserByToken(token: string): Promise<PublicUser | null> {
    if (!token) return null;
    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true }
    });
    if (!session) return null;
    if (session.expiresAt < new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }
    return sanitizeUser(session.user);
  }

  public static async logout(token: string): Promise<void> {
    if (!token) return;
    await prisma.session.deleteMany({ where: { token } });
  }
}
