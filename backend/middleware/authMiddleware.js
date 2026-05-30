const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'glucoconnect_chave_secreta_super_segura_123';

// 1. Middleware para autenticar o Token JWT genérico
const autenticarJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    // Formato padrão: "Bearer <TOKEN>"
    const token = authHeader.split(' ')[1];

    jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
      if (err) {
        return res.status(403).json({ error: 'Token inválido ou expirado. Acesso negado.' });
      }

      // Anexar o utilizador descodificado à requisição
      req.user = decodedUser;
      next();
    });
  } else {
    return res.status(401).json({ error: 'Token de autenticação ausente. Por favor, faça login.' });
  }
};

// 2. Middleware para verificar permissões de cargos (RBAC)
const verificarRole = (rolesPermitidas) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Utilizador não autenticado no sistema.' });
    }

    const { role } = req.user;

    // Verificar se o cargo está na lista de permissões da rota
    if (rolesPermitidas.includes(role)) {
      next(); // Cargo autorizado! Prossegue para o controller
    } else {
      return res.status(403).json({ 
        error: `Acesso proibido. Permissões insuficientes para a função de ${role}.` 
      });
    }
  };
};

module.exports = {
  autenticarJWT,
  verificarRole,
  JWT_SECRET
};
