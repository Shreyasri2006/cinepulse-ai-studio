import { PrismaClient } from '@prisma/client';

// Ensure DATABASE_URL defaults to SQLite dev.db if not explicitly set
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:./dev.db';
}

export const prisma = new PrismaClient();
