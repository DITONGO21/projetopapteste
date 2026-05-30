const { Sequelize } = require('sequelize');
require('dotenv').config();

let sequelize;

// Verificar se a configuração indica MySQL ou SQLite
if (process.env.DB_DIALECT === 'mysql') {
  console.log('🔌 A ligar à Base de Dados MySQL...');
  sequelize = new Sequelize(
    process.env.DB_NAME || 'glucoconnect',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      dialect: 'mysql',
      logging: false, // Desativar logs SQL no terminal
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    }
  );
} else {
  // Configuração padrão: SQLite (zero-config, perfeito para desenvolvimento local e PAP)
  console.log('📂 A usar Base de Dados SQLite local (database.sqlite)...');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './database.sqlite',
    logging: false // Desativar logs SQL no terminal para ficar limpo
  });
}

module.exports = sequelize;
