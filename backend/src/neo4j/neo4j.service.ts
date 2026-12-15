import { Global, Injectable, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import neo4j, { Driver, isInt, isDate, isDateTime, ManagedTransaction } from 'neo4j-driver';

/** Converts neo4j Integer / temporal values into plain JS values. */
export function toNative(value: any): any {
  if (value === null || value === undefined) return value;
  if (isInt(value)) return value.toNumber();
  if (isDateTime(value) || isDate(value)) return new Date(value.toString());
  if (Array.isArray(value)) return value.map(toNative);
  if (typeof value === 'object') {
    if ('properties' in value && 'labels' in value) return toNative(value.properties);
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) out[k] = toNative(v);
    return out;
  }
  return value;
}

@Injectable()
export class Neo4jService implements OnModuleDestroy {
  private readonly logger = new Logger(Neo4jService.name);
  readonly driver: Driver;
  readonly database = process.env.NEO4J_DATABASE || undefined;

  constructor() {
    this.driver = neo4j.driver(
      process.env.NEO4J_URI || 'bolt://localhost:7687',
      neo4j.auth.basic(process.env.NEO4J_USER || 'neo4j', process.env.NEO4J_PASSWORD || 'password123'),
      { disableLosslessIntegers: true },
    );
  }

  async read<T = Record<string, any>>(query: string, params: Record<string, any> = {}): Promise<T[]> {
    const session = this.driver.session({ database: this.database, defaultAccessMode: neo4j.session.READ });
    try {
      const res = await session.run(query, params);
      return res.records.map((r) => toNative(r.toObject()) as T);
    } finally {
      await session.close();
    }
  }

  async write<T = Record<string, any>>(query: string, params: Record<string, any> = {}): Promise<T[]> {
    const session = this.driver.session({ database: this.database, defaultAccessMode: neo4j.session.WRITE });
    try {
      const res = await session.run(query, params);
      return res.records.map((r) => toNative(r.toObject()) as T);
    } finally {
      await session.close();
    }
  }

  async writeTx<T>(work: (tx: ManagedTransaction) => Promise<T>): Promise<T> {
    const session = this.driver.session({ database: this.database });
    try {
      return await session.executeWrite(work);
    } finally {
      await session.close();
    }
  }

  async onModuleDestroy() {
    await this.driver.close();
  }
}

@Global()
@Module({ providers: [Neo4jService], exports: [Neo4jService] })
export class Neo4jModule {}
