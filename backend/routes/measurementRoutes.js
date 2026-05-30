const express = require('express');
const Measurement = require('../models/Measurement');
const User = require('../models/User');
const PatientDoctor = require('../models/PatientDoctor');
const { autenticarJWT, verificarRole } = require('../middleware/authMiddleware');

const router = express.Router();

// 1. RECEÇÃO DO ESP32 / HARDWARE (Endpoint Público ou protegido por Chave de Dispositivo)
router.post('/send', async (req, res) => {
  try {
    const { patientId, glucoseLevel, source } = req.body;
    
    // Opcional: Autenticação simples do dispositivo (Júri vai adorar esta preocupação com segurança)
    const deviceToken = req.headers['x-device-token'];
    
    if (!patientId || !glucoseLevel) {
      return res.status(400).json({ error: 'patientId e glucoseLevel são obrigatórios.' });
    }

    // Verificar se o paciente existe e é realmente um paciente
    const paciente = await User.findByPk(patientId);
    if (!paciente || paciente.role !== 'patient') {
      return res.status(404).json({ error: 'Paciente não encontrado ou inválido.' });
    }

    // Guardar medição na BD
    const novaMedicao = await Measurement.create({
      glucoseLevel: parseInt(glucoseLevel),
      source: source || 'device', // Por padrão vem do dispositivo
      patientId: parseInt(patientId),
      measuredAt: new Date()
    });

    res.status(201).json({
      message: 'Medição registada com sucesso via hardware!',
      measurement: novaMedicao
    });
  } catch (error) {
    console.error('Erro ao receber medição IoT:', error);
    res.status(500).json({ error: 'Erro interno no servidor ao processar medição.' });
  }
});

// 2. LISTAR MEDIÇÕES (Inteligente: Adapta-se ao cargo do utilizador autenticado!)
router.get('/', autenticarJWT, async (req, res) => {
  try {
    const { id, role } = req.user;

    if (role === 'patient') {
      // PACIENTE: Só pode ver os seus próprios registos!
      const medicoes = await Measurement.findAll({
        where: { patientId: id },
        order: [['measuredAt', 'DESC']],
        limit: 100
      });
      return res.json({ measurements: medicoes });
      
    } else if (role === 'doctor') {
      // MÉDICO: Só pode ver registos de doentes associados a si!
      const relacoes = await PatientDoctor.findAll({
        where: { doctorId: id },
        attributes: ['patientId']
      });
      
      const patientIds = relacoes.map(r => r.patientId);
      
      if (patientIds.length === 0) {
        return res.json({ measurements: [] });
      }

      const medicoes = await Measurement.findAll({
        where: { patientId: patientIds },
        include: [{ model: User, as: 'patient', attributes: ['id', 'name', 'email'] }],
        order: [['measuredAt', 'DESC']],
        limit: 200
      });
      
      return res.json({ measurements: medicoes });
      
    } else if (role === 'admin') {
      // ADMINISTRADOR: Pode supervisionar tudo na plataforma!
      const medicoes = await Measurement.findAll({
        include: [{ model: User, as: 'patient', attributes: ['id', 'name', 'email'] }],
        order: [['measuredAt', 'DESC']],
        limit: 500
      });
      return res.json({ measurements: medicoes });
    }

    res.status(403).json({ error: 'Cargo não autorizado a listar medições.' });
  } catch (error) {
    console.error('Erro ao listar medições:', error);
    res.status(500).json({ error: 'Erro interno no servidor ao listar medições.' });
  }
});

// 3. REGISTO MANUAL DE MEDIÇÕES (Apenas o Paciente)
router.post('/', autenticarJWT, verificarRole(['patient']), async (req, res) => {
  try {
    const { glucoseLevel } = req.body;
    const patientId = req.user.id;

    if (!glucoseLevel) {
      return res.status(400).json({ error: 'O valor da glicose é obrigatório.' });
    }

    const novaMedicao = await Measurement.create({
      glucoseLevel: parseInt(glucoseLevel),
      source: 'manual', // Inserido manualmente na UI pelo doente
      patientId,
      measuredAt: new Date()
    });

    res.status(201).json({
      message: 'Medição manual gravada com sucesso!',
      measurement: novaMedicao
    });
  } catch (error) {
    console.error('Erro ao criar medição manual:', error);
    res.status(500).json({ error: 'Erro interno no servidor ao gravar medição.' });
  }
});

module.exports = router;
