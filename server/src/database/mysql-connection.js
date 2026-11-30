const mysql = require('mysql2');
const { DB_CONFIG } = require('../config/env');

const db = mysql.createConnection(DB_CONFIG);

function dbQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function connectDatabase(onConnected) {
  db.connect((err) => {
    if (err) {
      console.error('MySQL connection error:', err.message);
      process.exit(1);
    }

    console.log('Connected to MySQL');
    if (typeof onConnected === 'function') {
      Promise.resolve(onConnected()).catch((migrationError) => {
        console.error('Database init error:', migrationError.message);
      });
    }
  });
}

module.exports = {
  db,
  dbQuery,
  connectDatabase,
};
