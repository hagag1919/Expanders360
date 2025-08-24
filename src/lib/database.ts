import mysql from 'mysql2/promise';
import type { QueryResult, RowDataPacket, ResultSetHeader } from 'mysql2';

interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

class DatabaseConnection {
  private static instance: DatabaseConnection;
  private pool: mysql.Pool;

  private constructor() {
    const config: DatabaseConfig = {
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'expansion',
    };

    this.pool = mysql.createPool({
      ...config,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public async getConnection(): Promise<mysql.PoolConnection> {
    return await this.pool.getConnection();
  }

  public async query(sql: string, params?: unknown[]): Promise<QueryResult> {
    const connection = await this.getConnection();
    try {
      const [results] = await connection.execute(sql, params);
      return results;
    } finally {
      connection.release();
    }
  }

  public async querySelect<T extends RowDataPacket>(sql: string, params?: unknown[]): Promise<T[]> {
    const result = await this.query(sql, params);
    return result as T[];
  }

  public async queryInsert(sql: string, params?: unknown[]): Promise<ResultSetHeader> {
    const result = await this.query(sql, params);
    return result as ResultSetHeader;
  }

  public async queryUpdate(sql: string, params?: unknown[]): Promise<ResultSetHeader> {
    const result = await this.query(sql, params);
    return result as ResultSetHeader;
  }

  public async queryDelete(sql: string, params?: unknown[]): Promise<ResultSetHeader> {
    const result = await this.query(sql, params);
    return result as ResultSetHeader;
  }

  public async transaction<T>(callback: (connection: mysql.PoolConnection) => Promise<T>): Promise<T> {
    const connection = await this.getConnection();
    try {
      await connection.beginTransaction();
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      const connection = await this.getConnection();
      await connection.ping();
      connection.release();
      return true;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  }

  public async close(): Promise<void> {
    await this.pool.end();
  }
}

export default DatabaseConnection;
