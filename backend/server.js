const express = require('express');
const cors = require('cors');
const sequelize = require('./config/db');

// Importar rotas
const authRoutes = require('./routes/authRoutes');
const measurementRoutes = require('./routes/measurementRoutes');
const aiRoutes = require('./routes/aiRoutes');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Configurar Middleware
app.use(cors({
  origin: '*', // Permitir que o frontend React ou mock HTML aceda livremente
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-device-token']
}));
app.use(express.json()); // Parser de JSON no corpo dos pedidos

// Ligar as rotas da API
app.use('/api/auth', authRoutes);
app.use('/api/measurements', measurementRoutes);
app.use('/api/ai', aiRoutes);

// Rota de Boas-vindas / Documentação rápida da API (perfeito para demonstração visual)
app.get('/', (req, res) => {
  res.json({
    project: 'GlucoConnect API Gateway - Projeto PAP',
    version: '1.0.0',
    status: 'ONLINE',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register (Público - Pacientes)',
        login: 'POST /api/auth/login (Público - Todos os cargos)',
        me: 'GET /api/auth/me (Protegido - Detalhes da conta atual)'
      },
      measurements: {
        send: 'POST /api/measurements/send (Público/IoT - Envio de leituras do ESP32)',
        list: 'GET /api/measurements (Protegido - Listagem baseada no cargo)',
        createManual: 'POST /api/measurements (Protegido - Registo manual pelo Paciente)'
      },
      ai: {
        chat: 'POST /api/ai/chat (Protegido/Paciente - Assistente de Diabetes)'
      }
    }
  });
});

// Inicializar Servidor e Ligação à Base de Dados
async function startServer() {
  try {
    // Verificar ligação com a base de dados (SQLite/MySQL)
    await sequelize.authenticate();
    console.log('✅ Ligação à Base de Dados estabelecida com sucesso.');

    // Sincronizar as tabelas (sem apagar dados no arranque normal)
    await sequelize.sync();
    console.log('✅ Base de dados sincronizada e modelos prontos.');

    // Iniciar o servidor HTTP Express
    app.listen(PORT, () => {
      console.log(`\n======================================================`);
      console.log(`🚀 GlucoConnect API ativa em: http://localhost:${PORT}`);
      console.log(`======================================================\n`);
    });
  } catch (error) {
    console.error('❌ Erro crítico ao iniciar o servidor:', error);
    process.exit(1);
  }
}

startServer();
