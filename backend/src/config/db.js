const { PrismaClient } = require('@prisma/client');
const env = require('./env');

function createPrismaClient() {
  const options = {
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  };

  // Use Neon's WebSocket driver adapter over port 443 when connecting to neon.tech
  // so networks/firewalls that block raw PostgreSQL port 5432 still work reliably.
  if (env.databaseUrl && env.databaseUrl.includes('neon.tech')) {
    try {
      const { PrismaNeon } = require('@prisma/adapter-neon');
      const { neonConfig } = require('@neondatabase/serverless');
      const ws = require('ws');
      neonConfig.webSocketConstructor = ws;
      options.adapter = new PrismaNeon({ connectionString: env.databaseUrl });
    } catch (err) {
      console.warn('[DB] Neon adapter unavailable, falling back to default Prisma TCP client:', err.message);
    }
  }

  return new PrismaClient(options);
}

const prisma = createPrismaClient();

module.exports = prisma;
