const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { autenticarJWT, JWT_SECRET } = require('../middleware/authMiddleware');

const router = express.Router();

// 1. REGISTO PÚBLICO (Apenas para Pacientes)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Por favor, preencha todos os campos obrigatórios.' });
    }

    // Verificar se o e-mail já existe
    const usuarioExistente = await User.findOne({ where: { email } });
    if (usuarioExistente) {
      return res.status(400).json({ error: 'Este e-mail já se encontra registado no sistema.' });
    }

    // Criar o utilizador explicitamente como Paciente (role = patient) por segurança!
    const novoPaciente = await User.create({
      name,
      email,
      password_hash: password, // O model User encripta no hook beforeCreate
      role: 'patient'
    });

    // Omitir hash do password na resposta
    const responseData = {
      id: novoPaciente.id,
      name: novoPaciente.name,
      email: novoPaciente.email,
      role: novoPaciente.role
    };

    res.status(201).json({ message: 'Conta de paciente registada com sucesso!', user: responseData });
  } catch (error) {
    console.error('Erro no registo:', error);
    res.status(500).json({ error: 'Erro interno no servidor ao registar utilizador.' });
  }
});

// 2. LOGIN UNIFICADO (Paciente, Médico e Administrador)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Por favor, insira o seu e-mail e palavra-passe.' });
    }

    // Encontrar utilizador pelo e-mail
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Credenciais inválidas. Verifique os dados inseridos.' });
    }

    // Validar palavra-passe usando método do model
    const passwordValido = await user.validarPassword(password);
    if (!passwordValido) {
      return res.status(401).json({ error: 'Credenciais inválidas. Verifique os dados inseridos.' });
    }

    // Gerar token JWT (expira em 24 horas)
    const token = jwt.sign(
      { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Login efetuado com sucesso!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro interno no servidor ao processar o login.' });
  }
});

// 3. CONSULTAR CONTA ATUAL (Rota Protegida por JWT)
router.get('/me', autenticarJWT, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'role', 'createdAt']
    });

    if (!user) {
      return res.status(404).json({ error: 'Utilizador não encontrado no sistema.' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Erro ao obter perfil:', error);
    res.status(500).json({ error: 'Erro interno no servidor ao obter dados do perfil.' });
  }
});

module.exports = router;
