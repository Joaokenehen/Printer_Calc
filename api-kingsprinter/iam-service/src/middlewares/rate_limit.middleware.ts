import rateLimit from 'express-rate-limit';

// Evita spam de envio de e-mail: máximo 3 pedidos a cada 15 min por IP
export const limiteEsqueciSenha = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    erro: 'Muitas solicitações de recuperação. Aguarde 15 minutos e tente novamente.',
  },
});

// Evita força bruta no código de 6 dígitos: máximo 10 tentativas a cada 15 min por IP
export const limiteRedefinirSenha = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    erro: 'Muitas tentativas de redefinição. Aguarde 15 minutos e tente novamente.',
  },
  
});