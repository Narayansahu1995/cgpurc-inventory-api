const mysql = require('mysql2/promise');

async function main() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'cgpurc_inventory_db',
      port: 3306
    });

    const [rows] = await connection.query('SELECT id, employee_code, name, role FROM employees');
    console.log('Employees in database:', rows);
  } catch (err) {
    console.error('Error details:', err.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

main();
