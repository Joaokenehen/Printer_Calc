import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { PapelUsuario, PlanoUsuario, StatusAssinatura } from '../models/usuario.model';
import {
  buscarUsuarioPorEmail,
  buscarUsuarioPorId,
  criarRegistroUsuario,
  listarTodosUsuarios,
  atualizarPapelUsuario,
  atualizarAssinaturaUsuario,
  atualizarSenhaELimparToken,
  buscarUsuarioPorTokenRecuperacao,
  salvarTokenRecuperacao,
  registrarTentativaInvalida
} from '../repositories/usuario.repository';
import { enviarEmailRecuperacao } from './email.service';

interface CriarUsuarioEntrada {
  nome: string;
  email: string;
  senha: string;
}

interface LoginEntrada {
  email: string;
  senha: string;
}

interface AlterarAssinaturaEntrada {
  id: number;
  plano: PlanoUsuario;
  status_assinatura: StatusAssinatura;
  dias_validade?: number;
}

const PLANOS_VALIDOS: PlanoUsuario[] = ['gratuito', 'pro'];
const STATUS_VALIDOS: StatusAssinatura[] = ['inativa', 'ativa', 'cancelada', 'expirada'];

function obterJwtSecret(): string {
  const segredo = process.env.JWT_SECRET;
  if (!segredo) {
    throw new Error('JWT_SECRET não configurado no ambiente.');
  }
  return segredo;
}

function gerarHashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function alterarPapelUsuario(id: number, papel: PapelUsuario) {
  if (papel !== 'usuario' && papel !== 'admin') {
    throw new Error('PAPEL_INVALIDO');
  }

  const usuarioAtualizado = await atualizarPapelUsuario(id, papel);

  if (!usuarioAtualizado) {
    throw new Error('USUARIO_NAO_ENCONTRADO');
  }

  return usuarioAtualizado;
}

export async function alterarAssinaturaUsuario({
  id,
  plano,
  status_assinatura,
  dias_validade,
}: AlterarAssinaturaEntrada) {
  if (!PLANOS_VALIDOS.includes(plano)) {
    throw new Error('PLANO_INVALIDO');
  }

  if (!STATUS_VALIDOS.includes(status_assinatura)) {
    throw new Error('STATUS_ASSINATURA_INVALIDO');
  }

  let expiraEm: Date | null = null;

  if (status_assinatura === 'ativa') {
    const dias = dias_validade && dias_validade > 0 ? dias_validade : 30;
    expiraEm = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
  }

  const usuarioAtualizado = await atualizarAssinaturaUsuario(
    id,
    plano,
    status_assinatura,
    expiraEm
  );

  if (!usuarioAtualizado) {
    throw new Error('USUARIO_NAO_ENCONTRADO');
  }

  return usuarioAtualizado;
}

export async function cadastrarUsuario({ nome, email, senha }: CriarUsuarioEntrada) {
  const usuarioExistente = await buscarUsuarioPorEmail(email);

  if (usuarioExistente) {
    throw new Error('EMAIL_JA_CADASTRADO');
  }

  const senhaHash = await bcrypt.hash(senha, 10);
  const usuario = await criarRegistroUsuario(nome, email, senhaHash);

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
  };
}

export async function autenticarUsuario({ email, senha }: LoginEntrada) {
  const usuario = await buscarUsuarioPorEmail(email);

  if (!usuario) {
    throw new Error('CREDENCIAIS_INVALIDAS');
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);

  if (!senhaValida) {
    throw new Error('CREDENCIAIS_INVALIDAS');
  }

  const token = jwt.sign(
    {
      sub: usuario.id,
      email: usuario.email,
      papel: usuario.papel,
    },
    obterJwtSecret(),
    { expiresIn: '1d' }
  );

  return {
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel,
    },
  };
}

export async function obterPerfilUsuario(id: number) {
  return buscarUsuarioPorId(id);
}

export async function listarUsuarios() {
  return listarTodosUsuarios();
}

export async function solicitarRecuperacaoSenha(email: string): Promise<void> {
  const usuario = await buscarUsuarioPorEmail(email);

  // Não revela se o e-mail existe no banco
  if (!usuario) return;

  const token = crypto.randomInt(100000, 1000000).toString();
  const tokenHash = gerarHashToken(token);
  const expiraEm = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos

  await salvarTokenRecuperacao(usuario.id, tokenHash, expiraEm);
  await enviarEmailRecuperacao(usuario.email, token);
}

export async function redefinirSenha(
  email: string,
  token: string,
  novaSenha: string,
): Promise<void> {
  const usuario = await buscarUsuarioPorEmail(email);

  if (!usuario || !usuario.token_recuperacao_hash || !usuario.token_recuperacao_expira_em) {
    throw new Error('TOKEN_RECUPERACAO_INVALIDO');
  }

  if (new Date(usuario.token_recuperacao_expira_em) <= new Date()) {
    throw new Error('TOKEN_RECUPERACAO_INVALIDO');
  }

  const tokenHash = gerarHashToken(token);

  if (usuario.token_recuperacao_hash !== tokenHash) {
    await registrarTentativaInvalida(usuario);
    throw new Error('TOKEN_RECUPERACAO_INVALIDO');
  }

  const novaSenhaHash = await bcrypt.hash(novaSenha, 10);
  await atualizarSenhaELimparToken(usuario.id, novaSenhaHash);
}