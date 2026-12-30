import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { PapelUsuario, PlanoUsuario, StatusAssinatura, Usuario } from '../models/usuario.model';
import {
  buscarUsuarioPorEmail,
  buscarUsuarioPorId,
  criarRegistroUsuario,
  listarTodosUsuarios,
  atualizarPapelUsuario,
  atualizarAssinaturaUsuario,
  atualizarSenhaELimparToken,
  salvarTokenRecuperacao,
  registrarTentativaInvalida,
  cancelarAssinaturaDoUsuario,
  reativarAssinaturaDoUsuario,
  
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

function adicionarMeses(dataBase: Date, meses = 1): Date {
  const resultado = new Date(dataBase);
  const diaOriginal = resultado.getDate();

  resultado.setMonth(resultado.getMonth() + meses);

  // Evita pular de mês quando o mês seguinte tem menos dias (ex.: 31/01 -> 28/02)
  if (resultado.getDate() < diaOriginal) {
    resultado.setDate(0);
  }

  return resultado;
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
    expiraEm =
      dias_validade && dias_validade > 0
        ? new Date(Date.now() + dias_validade * 24 * 60 * 60 * 1000)
        : adicionarMeses(new Date(), 1);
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

export function assinaturaEstaAtiva(
  usuario: Pick<Usuario, 'status_assinatura' | 'assinatura_expira_em'>
): boolean {
  const statusComAcesso =
    usuario.status_assinatura === 'ativa' || usuario.status_assinatura === 'cancelada';

  if (!statusComAcesso) return false;
  if (!usuario.assinatura_expira_em) return usuario.status_assinatura === 'ativa';

  return new Date(usuario.assinatura_expira_em) > new Date();
}

function formatarAssinatura(
  usuario: Pick<Usuario, 'plano' | 'status_assinatura' | 'assinatura_expira_em'>
) {
  const assinante = assinaturaEstaAtiva(usuario);

  return {
    plano: assinante ? usuario.plano : 'gratuito',
    status_assinatura:
      !assinante && (usuario.status_assinatura === 'ativa' || usuario.status_assinatura === 'cancelada')
        ? 'expirada'
        : usuario.status_assinatura,
    assinante,
  };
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
      ...formatarAssinatura(usuario),
    },
  };
}

export async function obterPerfilUsuario(id: number) {
  const usuario = await buscarUsuarioPorId(id);
  if (!usuario) return null;

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
    ...formatarAssinatura(usuario),
    assinatura_expira_em: usuario.assinatura_expira_em
  };
}

export async function cancelarPropriaAssinatura(id: number) {
  const usuario = await buscarUsuarioPorId(id);

  if (!usuario) {
    throw new Error('USUARIO_NAO_ENCONTRADO');
  }

  if (usuario.status_assinatura !== 'ativa' || !assinaturaEstaAtiva(usuario)) {
    throw new Error('ASSINATURA_NAO_ATIVA_OU_VENCIDA');
  }

  return cancelarAssinaturaDoUsuario(id);
}

export async function listarUsuarios() {
  const usuarios = await listarTodosUsuarios();

  return usuarios.map((usuario) => ({
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
    ...formatarAssinatura(usuario),
  }));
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

export async function reativarPropriaAssinatura(id: number) {
  const usuario = await buscarUsuarioPorId(id);

  if (!usuario) {
    throw new Error('USUARIO_NAO_ENCONTRADO');
  }

  if (usuario.status_assinatura !== 'cancelada' || !assinaturaEstaAtiva(usuario)) {
    throw new Error('ASSINATURA_NAO_PODE_SER_REATIVADA');
  }

  return reativarAssinaturaDoUsuario(id);
}

