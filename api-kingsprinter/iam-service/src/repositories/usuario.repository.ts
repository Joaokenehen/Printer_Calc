import {
  PapelUsuario,
  PlanoUsuario,
  StatusAssinatura,
  Usuario,
} from '../models/usuario.model';

const CAMPOS_PUBLICOS = [
  'id',
  'nome',
  'email',
  'papel',
  'plano',
  'status_assinatura',
  'assinatura_expira_em',
  'criado_em',
];

export async function buscarUsuarioPorEmail(email: string): Promise<Usuario | null> {
  return Usuario.findOne({ where: { email } });
}

export async function buscarUsuarioPorId(id: number) {
  return Usuario.findByPk(id, {
    attributes: CAMPOS_PUBLICOS,
  });
}

export async function criarRegistroUsuario(
  nome: string,
  email: string,
  senhaHash: string
): Promise<Usuario> {
  return Usuario.create({
    nome,
    email,
    senha_hash: senhaHash,
  });
}

export async function listarTodosUsuarios() {
  return Usuario.findAll({
    attributes: CAMPOS_PUBLICOS,
    order: [['id', 'DESC']],
  });
}

export async function atualizarPapelUsuario(id: number, papel: PapelUsuario) {
  const usuario = await Usuario.findByPk(id);
  if (!usuario) return null;

  usuario.papel = papel;
  await usuario.save();

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
  };
}

export async function atualizarAssinaturaUsuario(
  id: number,
  plano: PlanoUsuario,
  statusAssinatura: StatusAssinatura,
  assinaturaExpiraEm: Date | null
) {
  const usuario = await Usuario.findByPk(id);
  if (!usuario) return null;

  usuario.plano = plano;
  usuario.status_assinatura = statusAssinatura;
  usuario.assinatura_expira_em = assinaturaExpiraEm;
  await usuario.save();

  

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
    plano: usuario.plano,
    status_assinatura: usuario.status_assinatura,
    assinatura_expira_em: usuario.assinatura_expira_em,
  }; 
}

export async function salvarTokenRecuperacao(
  id: number,
  tokenHash: string,
  expiraEm: Date
): Promise<void> {
  await Usuario.update(
    {
      token_recuperacao_hash: tokenHash,
      token_recuperacao_expira_em: expiraEm,
      tentativas_recuperacao: 0,
    },
    { where: { id } }
  );
}

export async function atualizarSenhaELimparToken(
  id: number,
  novaSenhaHash: string
): Promise<void> {
  await Usuario.update(
    {
      senha_hash: novaSenhaHash,
      token_recuperacao_hash: null,
      token_recuperacao_expira_em: null,
      tentativas_recuperacao: 0,
    },
    { where: { id } }
  );
}

export async function registrarTentativaInvalida(usuario: Usuario): Promise<void> {
  const novasTentativas = usuario.tentativas_recuperacao + 1;

  if (novasTentativas >= 5) {
    await Usuario.update(
      {
        token_recuperacao_hash: null,
        token_recuperacao_expira_em: null,
        tentativas_recuperacao: 0,
      },
      { where: { id: usuario.id } }
    );
    return;
  }

  await Usuario.update(
    { tentativas_recuperacao: novasTentativas },
    { where: { id: usuario.id } }
  );
}

export async function cancelarAssinaturaDoUsuario(id: number) {
  const usuario = await Usuario.findByPk(id);
  if (!usuario) return null;

  usuario.status_assinatura = 'cancelada';
  await usuario.save();

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    plano: usuario.plano,
    status_assinatura: usuario.status_assinatura,
    assinatura_expira_em: usuario.assinatura_expira_em,
  };
}

export async function reativarAssinaturaDoUsuario(id: number) {
  const usuario = await Usuario.findByPk(id);
  if (!usuario) return null;

  usuario.status_assinatura = 'ativa';
  await usuario.save();

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    plano: usuario.plano,
    status_assinatura: usuario.status_assinatura,
    assinatura_expira_em: usuario.assinatura_expira_em,
  };
}