import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Madhu@2006',
  database: process.env.DB_NAME || 'slotswapper',
};

class Database {
  private pool: mysql.Pool;

  constructor() {
    this.pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4',
      timezone: '+00:00',
    });
    
    // Test connection
    this.testConnection();
  }

  async testConnection() {
    try {
      const connection = await this.pool.getConnection();
      console.log('✅ MySQL connected successfully');
      
      // Test if database is selected
      const [rows] = await connection.execute('SELECT DATABASE() as current_db');
      console.log('📊 Current database:', (rows as any)[0].current_db);
      
      connection.release();
    } catch (error) {
      console.error('❌ MySQL connection failed:', error);
      throw error;
    }
  }

  async getConnection() {
    return await this.pool.getConnection();
  }

  async query(sql: string, params: any[] = []) {
    let connection;
    try {
      // Sanitize parameters: convert undefined to null
      const sanitizedParams = params.map(param => {
        if (param === undefined) {
          console.log('🔄 Converting undefined to null');
          return null;
        }
        return param;
      });
      
      console.log('📝 Executing query:', sql);
      console.log('🔧 Params count:', params.length);
      console.log('🔧 Original params:', params);
      console.log('🔧 Sanitized params:', sanitizedParams);
      
      connection = await this.pool.getConnection();
      const [results] = await connection.execute(sql, sanitizedParams);
      
      console.log('✅ Query executed successfully');
      return results;
    } catch (error: any) {
      console.error('❌ DATABASE QUERY ERROR:');
      console.error('Error name:', error.name);
      console.error('Error code:', error.code);
      console.error('Error number:', error.errno);
      console.error('SQL State:', error.sqlState);
      console.error('SQL Message:', error.sqlMessage);
      console.error('Full error:', error);
      console.error('Problematic SQL:', sql);
      console.error('Problematic params:', params);
      throw error;
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }

  async initDatabase() {
    try {
      // First, create database if it doesn't exist
      await this.createDatabase();
      
      // Then create tables
      await this.createTables();
      console.log('✅ Database initialized successfully');
    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  private async createDatabase() {
    let tempPool;
    try {
      // Create a temporary connection without database to create the database
      const tempConfig = { ...dbConfig };
      delete (tempConfig as any).database;
      
      tempPool = mysql.createPool(tempConfig);
      await tempPool.execute(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      console.log(`✅ Database '${dbConfig.database}' created or already exists`);
    } catch (error) {
      console.error('❌ Database creation failed:', error);
      throw error;
    } finally {
      if (tempPool) {
        await tempPool.end();
      }
    }
  }

  private async createTables() {
    // Users table
    await this.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Events table
    await this.query(`
      CREATE TABLE IF NOT EXISTS events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        start_time DATETIME NOT NULL,
        end_time DATETIME NOT NULL,
        status ENUM('BUSY', 'SWAPPABLE', 'SWAP_PENDING', 'SWAPPED') DEFAULT 'BUSY',
        user_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id),
        INDEX idx_status (status),
        INDEX idx_start_time (start_time)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Swap requests table
    await this.query(`
      CREATE TABLE IF NOT EXISTS swap_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        requester_id INT NOT NULL,
        requested_event_id INT NOT NULL,
        offered_event_id INT NOT NULL,
        status ENUM('PENDING', 'ACCEPTED', 'REJECTED') DEFAULT 'PENDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (requested_event_id) REFERENCES events(id) ON DELETE CASCADE,
        FOREIGN KEY (offered_event_id) REFERENCES events(id) ON DELETE CASCADE,
        UNIQUE KEY unique_pending_request (requester_id, requested_event_id, offered_event_id, status),
        INDEX idx_requester_id (requester_id),
        INDEX idx_requested_event_id (requested_event_id),
        INDEX idx_offered_event_id (offered_event_id),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('🎯 All tables created successfully');
  }
}

export const database = new Database();