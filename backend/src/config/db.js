const { PrismaClient } = require('@prisma/client');
const { PrismaNeon } = require('@prisma/adapter-neon');
const { neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
const env = require('./env');

const log = env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'];
const isRealPrismaClient = typeof PrismaClient?.prototype?.$connect === 'function';
const isNeonUrl = typeof env.databaseUrl === 'string' && env.databaseUrl.includes('neon.tech');

let prisma;

if (isRealPrismaClient && isNeonUrl) {
  neonConfig.webSocketConstructor = ws;
  const adapter = new PrismaNeon({ connectionString: env.databaseUrl });
  prisma = new PrismaClient({ adapter, log });
} else {
  prisma = new PrismaClient({ log });
}

module.exports = prisma;
