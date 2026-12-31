import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { PapelUsuario } from '../models/usuario.model';
import { buscarUsuarioPorId } from '../repositories/usuario.repository';

export interface PayloadToken {
  sub: number;
  email: string;
  papel: PapelUsuario;
}

export interface RequisicaoAutenticada extends Request {
  usuario?: PayloadToken;
}

export function autenticarToken(
  req: RequisicaoAutenticada,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Token não informado ou malformado.' });
  }

  const token = authHeader.split(' ')[1];
  const segredo = process.env.JWT_SECRET;

  if (!segredo) {
    return res.status(500).json({ erro: 'JWT_SECRET não configurado.' });
  }

  try {
    const decodificado = jwt.verify(token, segredo) as unknown as PayloadToken;
    req.usuario = decodificado;
    return next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

export function autorizarPapeis(...papeisPermitidos: PapelUsuario[]) {
  return (req: RequisicaoAutenticada, res: Response, next: NextFunction) => {
    if (!req.usuario) {
      return res.status(401).json({ erro: 'Usuário não autenticado.' });
    }

    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return res.status(403).json({ erro: 'Acesso negado para o seu perfil.' });
    }

    return next();
  };
}

export async function exigirAssinaturaAtiva(
  req: RequisicaoAutenticada,
  res: Response,
  next: NextFunction
) {
  if (!req.usuario) {
    return res.status(401).json({ erro: 'Usuário não autenticado.' });
  }

  if (req.usuario.papel === 'admin') {
    return next();
  }

  const usuario = await buscarUsuarioPorId(req.usuario.sub);

  if (!usuario) {
    return res.status(404).json({ erro: 'Usuário não encontrado.' });
  }

  const assinaturaNaoExpirada =
    !usuario.assinatura_expira_em || new Date(usuario.assinatura_expira_em) > new Date();

  if (usuario.status_assinatura !== 'ativa' || !assinaturaNaoExpirada) {
    return res.status(403).json({
      erro: 'Recurso exclusivo para assinantes ativos.',
    });
  }

  return next();
}