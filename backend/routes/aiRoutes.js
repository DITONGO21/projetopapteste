const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Measurement = require('../models/Measurement');
const User = require('../models/User');
const { autenticarJWT, verificarRole } = require('../middleware/authMiddleware');
require('dotenv').config();

const router = express.Router();

// Inicializar a API do Gemini se a chave estiver disponível no ficheiro .env
const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;

if (apiKey && apiKey !== 'SUA_CHAVE_API_AQUI') {
  try {
    genAI = new GoogleGenerativeAI(apiKey);
    console.log('🤖 Módulo Gemini AI inicializado com sucesso.');
  } catch (err) {
    console.error('Erro ao inicializar o cliente Google Generative AI:', err);
  }
} else {
  console.log('⚠️ Sem chave Gemini API válida. A usar motor de simulação clínica inteligente (modo offline).');
}

// CHAT COM A IA (Apenas acessível a Pacientes)
router.post('/chat', autenticarJWT, verificarRole(['patient']), async (req, res) => {
  try {
    const { message } = req.body;
    const patientId = req.user.id;

    if (!message) {
      return res.status(400).json({ error: 'Por favor, envie uma mensagem.' });
    }

    // 1. Ir buscar as últimas 5 medições de glicose do paciente para dar contexto à IA
    const ultimasMedicoes = await Measurement.findAll({
      where: { patientId },
      order: [['measuredAt', 'DESC']],
      limit: 5
    });

    const valuesStr = ultimasMedicoes.length > 0 
      ? ultimasMedicoes.map(m => `${m.glucoseLevel} mg/dL (${m.source} em ${m.measuredAt.toISOString().split('T')[0]})`).join(', ')
      : 'Nenhuma medição registada até ao momento.';

    const ultimaLeitura = ultimasMedicoes[0] ? ultimasMedicoes[0].glucoseLevel : 115;

    // 2. Construir o Prompt de Sistema com o histórico clínico real
    const promptSistema = `
      Atuas como a "GlucoAI", um assistente de IA compassivo, empático e especializado em apoiar pessoas com diabetes. 
      O teu objetivo é responder a dúvidas sobre diabetes, sugerir hábitos saudáveis (alimentação, exercício) e dar alertas úteis.
      
      Dados de contexto do paciente:
      - Nome: ${req.user.name}
      - E-mail: ${req.user.email}
      - Últimas 5 medições de glicemia: [ ${valuesStr} ]
      - Leitura mais recente: ${ultimaLeitura} mg/dL
      
      Regras Clínicas de Segurança Obrigatórias:
      1. Lembra sempre o paciente de forma amigável que és um assistente virtual e que as tuas respostas são educacionais, não substituindo consultas médicas com o seu médico (Dr. Carlos Antunes).
      2. Se o valor mais recente for inferior a 70 mg/dL (Hipoglicemia), instrui-o imediatamente com a "Regra dos 15-15" (ingerir 15g de hidratos rápidos, esperar 15min e repetir teste).
      3. Se o valor mais recente for superior a 180 mg/dL (Hiperglicemia), aconselha hidratação abundante com água, repouso, alimentação sem hidratos simples e caminhada muito leve. Se estiver acima de 250 mg/dL, contraindica exercício físico.
      
      O paciente pergunta: "${message}"
      
      Responde em Português de Portugal, de forma concisa e amigável.
    `;

    // 3. Decidir se usamos a API real do Gemini ou o motor de simulação (Offline)
    if (genAI) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent(promptSistema);
        const responseText = result.response.text();
        
        return res.json({ response: responseText, source: 'Gemini API' });
      } catch (geminiError) {
        console.error('Falha na chamada ao Gemini API. A acionar motor local offline...', geminiError);
        // Continuar para o motor de simulação em caso de falha da API
      }
    }

    // MOTOR DE SIMULAÇÃO INTELIGENTE (Segurança e funcionamento local garantidos)
    let respostaSimulada = '';
    const query = message.toLowerCase();

    if (ultimaLeitura < 70) {
      // Hipoglicemia
      respostaSimulada = `🚨 **Alerta de Glicose Baixa (${ultimaLeitura} mg/dL)!** Olá ${req.user.name}, deves agir rapidamente.\n\nAplica a **Regra dos 15-15**:\n1. Consome **15g de açúcar rápido** (ex: meio copo de sumo de fruta, 1 colher de sopa de açúcar na água, ou 3 rebuçados).\n2. Descansa e aguarda **15 minutos**.\n3. Mede novamente com o teu dispositivo.\n\n*Evita fazer exercício agora. Lembra-te que sou um assistente virtual, consulta sempre o Dr. Carlos se os valores não normalizarem!*`;
    } else if (ultimaLeitura > 180) {
      // Hiperglicemia
      respostaSimulada = `⚠️ **Valor de Glicose Elevado (${ultimaLeitura} mg/dL)!** Olá ${req.user.name}. Para ajudar a baixar:\n1. **Hidrata-te:** Beba imediatamente 2 a 3 copos de água.\n2. **Evita açúcares** ou hidratos refinados nas próximas horas.\n3. **Repouso/Movimento Suave:** Se te sentires bem, uma caminhada suave de 15 minutos ajuda a consumir a glicose. (Evita exercícios intensos se estiver acima de 250).\n\n*Nota: Este conselho é educativo. Contacta o Dr. Carlos se persistir.*`;
    } else if (query.includes('comer') || query.includes('refei') || query.includes('pequeno-almoco') || query.includes('dieta') || query.includes('aliment')) {
      // Pergunta de alimentação
      respostaSimulada = `Olá ${req.user.name}! Com o teu valor atual estável de **${ultimaLeitura} mg/dL**, para a tua próxima refeição sugiro focar em fibras e proteínas de absorção lenta, que evitam picos glicémicos:\n- **Papas de aveia integral** com sementes de linhaça e canela.\n- **Ovos mexidos** com espinafres acompanhados de uma fatia de pão de centeio.\n- Frutos secos (nozes, amêndoas) como snack.\n\n*Lembra-te de ajustar as doses de insulina conforme indicado pelo Dr. Carlos.*`;
    } else if (query.includes('exercic') || query.includes('desporto') || query.includes('treino') || query.includes('correr')) {
      // Pergunta de exercício
      respostaSimulada = `🟢 Excelente iniciativa, ${req.user.name}! O teu valor de **${ultimaLeitura} mg/dL** está excelente para atividade física. \n- **Treino curto (<45 min):** Podes iniciar com segurança.\n- **Treino longo:** Leva contigo um pacote de açúcar ou uma peça de fruta para o caso de a glicose baixar repentinamente.\n\n*Dica: Mede novamente após o treino usando o dispositivo IoT para ver o efeito benéfico do desporto.*`;
    } else {
      // Pergunta geral
      respostaSimulada = `Olá ${req.user.name}! Sou a **GlucoAI**. Analisei a tua leitura mais recente de **${ultimaLeitura} mg/dL** (que se encontra estável e saudável). Estou aqui para ajudar-te com dúvidas de alimentação, exercício ou análise de hábitos. Como posso ajudar-te hoje? \n\n*Aviso: Sou uma IA de apoio e não substituo as orientações médicas oficiais do teu médico.*`;
    }

    res.json({ response: respostaSimulada, source: 'Motor Offline Local' });
  } catch (error) {
    console.error('Erro no assistente de IA:', error);
    res.status(500).json({ error: 'Erro interno no servidor ao processar o assistente inteligente.' });
  }
});

module.exports = router;
