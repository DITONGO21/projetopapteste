const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const User = require('./User');

const Measurement = sequelize.define('Measurement', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  glucoseLevel: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 20,
      max: 500
    }
  },
  measuredAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  source: {
    type: DataTypes.STRING, // "device" ou "manual"
    allowNull: false,
    defaultValue: 'manual'
  },
  patientId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  }
});

// Definir a associação: Uma medição pertence a um paciente (User)
Measurement.belongsTo(User, { as: 'patient', foreignKey: 'patientId', onDelete: 'CASCADE' });
User.hasMany(Measurement, { as: 'measurements', foreignKey: 'patientId' });

module.exports = Measurement;
