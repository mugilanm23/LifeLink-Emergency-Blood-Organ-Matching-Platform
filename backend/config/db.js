const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  port: parseInt(process.env.DB_PORT || '3306'),
};

let pool;

async function initializeDatabase() {
  try {
    // 1. Create a single connection to MySQL server without selecting a database
    const tempConnection = await mysql.createConnection(dbConfig);
    const dbName = process.env.DB_NAME || 'lifelink';
    
    // Create database if not exists
    await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await tempConnection.end();
    console.log(`Database '${dbName}' verified/created.`);

    // 2. Create the connection pool with the database selected
    pool = mysql.createPool({
      ...dbConfig,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test the pool connection
    const connectionTest = await pool.getConnection();
    connectionTest.release();
    console.log('Database connection pool established successfully.');

    // 3. Load database.sql and execute the DDL queries to create tables
    const sqlPath = path.join(__dirname, '..', 'database.sql');
    if (fs.existsSync(sqlPath)) {
      const sqlContent = fs.readFileSync(sqlPath, 'utf8');
      
      // Clean and split SQL commands (handling comments and whitespace)
      const cleanSql = sqlContent
        .replace(/--.*$/gm, '')
        .replace(/\/\*[\s\S]*?\*\//g, '');

      const queries = cleanSql
        .split(';')
        .map(q => q.trim())
        .filter(q => q.length > 0);

      const dbConn = await pool.getConnection();
      try {
        for (let query of queries) {
          // Skip database creation queries inside the sql since we already handled it
          if (query.toUpperCase().startsWith('CREATE DATABASE') || query.toUpperCase().startsWith('USE ')) {
            continue;
          }
          await dbConn.query(query);
        }
        console.log('Database tables verified/created successfully.');

        // Seed demo accounts if empty
        const [userRows] = await dbConn.query('SELECT COUNT(*) as count FROM users');
        if (userRows[0].count === 0) {
          console.log('Seeding initial demo data...');
          const bcrypt = require('bcryptjs');
          const salt = await bcrypt.genSalt(10);
          const hashedPassword = await bcrypt.hash('password123', salt);
          
          await dbConn.query(
            'INSERT INTO users (username, email, password, role, blood_group, city, availability) VALUES ?',
            [[
              ['Alice Smith (O+)', 'donor@lifelink.com', hashedPassword, 'donor', 'O+', 'New York', 1],
              ['Bob Jones (O-)', 'donor2@lifelink.com', hashedPassword, 'donor', 'O-', 'New York', 1],
              ['City General Hospital', 'hospital@lifelink.com', hashedPassword, 'hospital', null, 'New York', null],
              ['System Admin', 'admin@lifelink.com', hashedPassword, 'admin', null, null, null]
            ]]
          );
          console.log('Demo data seeded successfully:');
          console.log('- Donor (O+): donor@lifelink.com / password123');
          console.log('- Donor (O-): donor2@lifelink.com / password123');
          console.log('- Hospital: hospital@lifelink.com / password123');
          console.log('- Admin: admin@lifelink.com / password123');
        }
      } catch (err) {
        console.error('Error executing DDL or seeding:', err.message);
      } finally {
        dbConn.release();
      }
    } else {
      console.warn('database.sql file not found. Tables could not be auto-initialized.');
    }
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    console.error('Make sure your MySQL server is running and configuration in backend/.env is correct.');
    throw error;
  }
}

module.exports = {
  initializeDatabase,
  query: (sql, params) => {
    if (!pool) {
      throw new Error('Database pool has not been initialized yet.');
    }
    return pool.query(sql, params);
  },
  getPool: () => pool
};
