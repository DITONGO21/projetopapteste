const sequelize = require('./config/db');
const User = require('./models/User');
const Measurement = require('./models/Measurement');
const PatientDoctor = require('./models/PatientDoctor');

async function seed() {
  try {
    console.log('🔄 A inicializar a base de dados (sincronização de tabelas)...');
    
    // force: true reconstrói as tabelas do zero eliminando dados anteriores
    await sequelize.sync({ force: true });
    console.log('✅ Tabelas criadas com sucesso!');

    console.log('👥 A criar contas de utilizador padrão...');

    // 1. Criar o Administrador
    const admin = await User.create({
      name: 'Gestor Geral (Admin)',
      email: 'admin@glucoconnect.pt',
      password_hash: 'admin123', // O model User encripta com Bcrypt no hook beforeCreate
      role: 'admin'
    });

    // 2. Criar o Médico
    const doctor = await User.create({
      name: 'Dr. Carlos Antunes',
      email: 'doctor@glucoconnect.pt',
      password_hash: 'doctor123',
      role: 'doctor'
    });

    // 3. Criar o Paciente
    const patient = await User.create({
      name: 'Breno Silva',
      email: 'patient@glucoconnect.pt',
      password_hash: 'patient123',
      role: 'patient'
    });

    console.log('✅ Utilizadores padrão inseridos:');
    console.log('   - Admin:   admin@glucoconnect.pt  (senha: admin123)');
    console.log('   - Médico:  doctor@glucoconnect.pt (senha: doctor123)');
    console.log('   - Doente:  patient@glucoconnect.pt (senha: patient123)');

    console.log('🔗 A criar relação clínica Médico-Paciente...');
    
    // Associar o doente Breno Silva ao Dr. Carlos Antunes
    await PatientDoctor.create({
      patientId: patient.id,
      doctorId: doctor.id
    });
    console.log('✅ Relação médica estabelecida com sucesso.');

    console.log('📈 A inserir histórico de glicemias de teste...');

    // Inserir medições simuladas cronológicas para o doente Breno Silva
    const dataAtual = new Date();
    
    const medicoes = [
      {
        glucoseLevel: 95,
        source: 'device',
        patientId: patient.id,
        measuredAt: new Date(dataAtual.getTime() - 24 * 60 * 60 * 1000) // Ontem de manhã
      },
      {
        glucoseLevel: 145,
        source: 'manual',
        patientId: patient.id,
        measuredAt: new Date(dataAtual.getTime() - 18 * 60 * 60 * 1000) // Ontem após almoço
      },
      {
        glucoseLevel: 110,
        source: 'device',
        patientId: patient.id,
        measuredAt: new Date(dataAtual.getTime() - 12 * 60 * 60 * 1000) // Ontem ao fim do dia
      },
      {
        glucoseLevel: 122,
        source: 'device',
        patientId: patient.id,
        measuredAt: new Date(dataAtual.getTime() - 4 * 60 * 60 * 1000)  // Hoje de manhã
      },
      {
        glucoseLevel: 115,
        source: 'device',
        patientId: patient.id,
        measuredAt: new Date(dataAtual.getTime() - 1 * 60 * 60 * 1000)  // Há 1 hora
      }
    ];

    await Measurement.bulkCreate(medicoes);
    console.log('✅ Histórico de 5 medições inserido com sucesso.');

    console.log('\n🌟 BASE DE DADOS INICIALIZADA COM SUCESSO! 🌟');
    process.exit(0);

  } catch (error) {
    console.error('❌ Erro durante a inicialização da base de dados:', error);
    process.exit(1);
  }
}

seed();
