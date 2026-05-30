const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const User = require('./User');

const PatientDoctor = sequelize.define('PatientDoctor', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  patientId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true, // Um paciente só pode ter um médico associado (segundo as regras do projeto)
    references: {
      model: User,
      key: 'id'
    }
  },
  doctorId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  }
});

// Associações
User.belongsToMany(User, { as: 'Patients', through: PatientDoctor, foreignKey: 'doctorId', otherKey: 'patientId' });
User.belongsTo(User, { as: 'Doctor', through: PatientDoctor, foreignKey: 'patientId', otherKey: 'doctorId' });

module.exports = PatientDoctor;
