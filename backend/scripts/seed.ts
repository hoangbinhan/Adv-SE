/**
 * Seeds an empty installation (platform-deployment spec):
 * 1. demo accounts when the User table is empty;
 * 2. the question bank (neo4j/seed/*.cypher) when Neo4j has no Question node.
 * Safe to run on every container start.
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { existsSync, readFileSync } from 'fs';
import neo4j from 'neo4j-driver';
import { join, resolve } from 'path';

const ACCOUNTS = [
  { username: 'admin', password: 'admin123', fullName: 'Quản trị viên', role: 'ADMIN' as const },
  { username: 'gv01', password: 'gv123456', fullName: 'Giáo viên Demo', role: 'TEACHER' as const },
  { username: 'hs01', password: 'hs123456', fullName: 'Học sinh Demo', role: 'STUDENT' as const },
];

/** Splits a .cypher file into statements: drop `//` comment lines, split on `;` followed by a blank line. */
export function splitCypher(text: string): string[] {
  return text
    .split('\n')
    .filter((l) => !l.trim().startsWith('//'))
    .join('\n')
    .split(/;\s*\n\s*\n/)
    .map((s) => s.trim().replace(/;\s*$/, ''))
    .filter(Boolean);
}

function seedDir() {
  const candidates = [process.env.NEO4J_SEED_DIR, resolve(__dirname, '../../neo4j/seed'), resolve(__dirname, '../../../neo4j/seed'), '/app/neo4j/seed'];
  const dir = candidates.find((d) => d && existsSync(join(d, 'question-bank.cypher')));
  if (!dir) throw new Error('neo4j seed files not found, set NEO4J_SEED_DIR');
  return dir;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function seedAccounts() {
  const prisma = new PrismaClient();
  try {
    if ((await prisma.user.count()) > 0) return console.log('[seed] accounts: skipped (users exist)');
    for (const a of ACCOUNTS)
      await prisma.user.create({
        data: { username: a.username, fullName: a.fullName, role: a.role, passwordHash: await bcrypt.hash(a.password, 10) },
      });
    console.log(`[seed] accounts: created ${ACCOUNTS.map((a) => a.username).join(', ')}`);
  } finally {
    await prisma.$disconnect();
  }
}

async function seedNeo4j() {
  const driver = neo4j.driver(
    process.env.NEO4J_URI || 'bolt://localhost:7687',
    neo4j.auth.basic(process.env.NEO4J_USER || 'neo4j', process.env.NEO4J_PASSWORD || 'password123'),
  );
  const database = process.env.NEO4J_DATABASE || undefined;
  try {
    for (let i = 1; ; i++) {
      try {
        await driver.verifyConnectivity({ database });
        break;
      } catch (e) {
        if (i >= 60) throw e;
        console.log(`[seed] waiting for Neo4j (${i})…`);
        await sleep(2000);
      }
    }
    const session = driver.session({ database });
    try {
      const res = await session.run('MATCH (q:Question) RETURN count(q) AS n');
      const n = res.records[0].get('n').toNumber();
      if (n > 0 && process.env.SEED_FORCE !== 'true') return console.log(`[seed] neo4j: skipped (${n} questions exist)`);
      const dir = seedDir();
      for (const file of ['question-bank.cypher', 'normalize.cypher']) {
        const statements = splitCypher(readFileSync(join(dir, file), 'utf8'));
        for (const s of statements) await session.run(s);
        console.log(`[seed] neo4j: ${file} (${statements.length} statements)`);
      }
      const after = await session.run('MATCH (q:Question) RETURN count(q) AS n');
      console.log(`[seed] neo4j: ${after.records[0].get('n').toNumber()} questions`);
    } finally {
      await session.close();
    }
  } finally {
    await driver.close();
  }
}

async function main() {
  await seedAccounts();
  if (process.env.SKIP_NEO4J_SEED === 'true') return console.log('[seed] neo4j: skipped (SKIP_NEO4J_SEED)');
  await seedNeo4j();
}

if (require.main === module)
  main().catch((e) => {
    console.error('[seed] failed:', e);
    process.exit(1);
  });
