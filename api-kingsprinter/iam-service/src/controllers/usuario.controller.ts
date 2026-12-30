import { Request, Response } from 'express';
import { RequisicaoAutenticada } from '../middlewares/auth.middleware';
import {
  autenticarUsuario,
  cadastrarUsuario,
  listarUsuarios,
  obterPerfilUsuario,
  alterarPapelUsuario,
  alterarAssinaturaUsuario,
  redefinirSenha,
  solicitarRecuperacaoSenha,
  cancelarPropriaAssinatura,
  reativarPropriaAssinatura
} from '../services/usuario.service';

export async function criarUsuarioController(req: Request, res: Response) {
  const { nome, email, senha } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).json({ erro: 'nome, email e senha são obrigatórios.' });
  }

  if(typeof senha !== 'string' || senha.length < 6) {
    return res.status(400).json({ erro: 'Senha muito curta, ter pelo menos 6 caracteres'});
  }

  if (!/[A-Z]/.test(senha)) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos uma letra maiúscula.' });
  }

  if (!/[^A-Za-z0-9]/.test(senha)) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos um caractere especial.' });
  }

  try {
    const usuario = await cadastrarUsuario({ nome, email, senha });
    return res.status(201).json(usuario);
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'EMAIL_JA_CADASTRADO') {
      return res.status(409).json({ erro: 'E-mail já cadastrado.' });
    }

    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao criar usuário.' });
  }
}

export async function alterarPapelController(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { papel } = req.body;

  if (Number.isNaN(id) || !papel) {
    return res.status(400).json({ erro: 'id válido e papel são obrigatórios.' });
  }

  try {
    const usuario = await alterarPapelUsuario(id, papel);
    return res.status(200).json(usuario);
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'PAPEL_INVALIDO') {
      return res.status(400).json({ erro: 'Papel inválido. Use um papel valido.' });
    }
    if (erro instanceof Error && erro.message === 'USUARIO_NAO_ENCONTRADO') {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }

    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao alterar papel.' });
  }
}

export async function loginController(req: Request, res: Response) {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erro: 'email e senha são obrigatórios.' });
  }

  try {
    const resultado = await autenticarUsuario({ email, senha });
    return res.status(200).json(resultado);
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'CREDENCIAIS_INVALIDAS') {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao autenticar usuário.' });
  }
}

export async function perfilController(req: RequisicaoAutenticada, res: Response) {
  try {
    const usuario = await obterPerfilUsuario(req.usuario!.sub);

    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }

    return res.status(200).json(usuario);
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao buscar perfil.' });
  }
}

export async function listarUsuariosController(_req: Request, res: Response) {
  try {
    const usuarios = await listarUsuarios();
    if(usuarios.length === 1){

      return res.status(200).json({
      mensagem: 'O único usuário existente é o seu.',
      usuarios,
      });   
    }
    return res.status(200).json(usuarios);
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao listar usuários.' });
  }
}

export async function alterarAssinaturaController(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { plano, status_assinatura, dias_validade } = req.body;

  if (Number.isNaN(id) || !plano || !status_assinatura) {
    return res.status(400).json({
      erro: 'id válido, plano e status_assinatura são obrigatórios.',
    });
  }

  try {
    const usuario = await alterarAssinaturaUsuario({
      id,
      plano,
      status_assinatura,
      dias_validade,
    });
    return res.status(200).json(usuario);
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'PLANO_INVALIDO') {
      return res.status(400).json({ erro: 'Plano inválido. Use "gratuito" ou "pro".' });
    }
    if (erro instanceof Error && erro.message === 'STATUS_ASSINATURA_INVALIDO') {
      return res.status(400).json({
        erro: 'Status inválido. Use "inativa", "ativa", "cancelada" ou "expirada".',
      });
    }
    if (erro instanceof Error && erro.message === 'USUARIO_NAO_ENCONTRADO') {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }

    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao alterar assinatura.' });
  }
}

export function validarAcessoProController(req: RequisicaoAutenticada, res: Response) {
  return res.status(200).json({
    mensagem: 'Acesso Pro liberado.',
    usuario_id: req.usuario?.sub,
  });
}

export async function esqueciSenhaController(req: Request, res: Response) {
  const { email } = req.body;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ erro: 'E-mail é obrigatório.' });
  }

  try {
    await solicitarRecuperacaoSenha(email);
    return res.status(200).json({
      mensagem: 'Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação.',
    });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao solicitar recuperação de senha.' });
  }
}

export async function redefinirSenhaController(req: Request, res: Response) {
  const { email, token, nova_senha } = req.body;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ erro: 'E-mail é obrigatório.' });
  }

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ erro: 'Token é obrigatório.' });
  }

  if (typeof nova_senha !== 'string' || nova_senha.length < 6) {
    return res.status(400).json({ erro: 'A nova senha deve ter pelo menos 6 caracteres.' });
  }

  if (!/[A-Z]/.test(nova_senha)) {
    return res.status(400).json({ erro: 'A nova senha deve ter pelo menos uma letra maiúscula.' });
  }

  if (!/[^A-Za-z0-9]/.test(nova_senha)) {
    return res.status(400).json({ erro: 'A nova senha deve ter pelo menos um caractere especial.' });
  }

  try {
    await redefinirSenha(email, token, nova_senha);
    return res.status(200).json({ mensagem: 'Senha redefinida com sucesso.' });
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'TOKEN_RECUPERACAO_INVALIDO') {
      return res.status(400).json({ erro: 'Código inválido ou expirado.' });
    }

    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao redefinir senha.' });
  }
}

export async function cancelarAssinaturaPropria(req: RequisicaoAutenticada, res: Response) {
  try {
    const resultado = await cancelarPropriaAssinatura(req.usuario!.sub);
    return res.status(200).json({
      mensagem: 'Assinatura cancelada. O acesso continuará disponível até o fim do período atual.',
      usuario: resultado,
    });
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'USUARIO_NAO_ENCONTRADO') {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }
    if (erro instanceof Error && erro.message === 'ASSINATURA_NAO_ATIVA_OU_VENCIDA') {
      return res.status(400).json({ erro: 'Você não possui uma assinatura ativa para cancelar.' });
    }

    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao cancelar assinatura.' });
  }
}

export async function reativarAssinaturaPropria(req: RequisicaoAutenticada, res: Response) {
  try {
    const resultado = await reativarPropriaAssinatura(req.usuario!.sub);
    return res.status(200).json({
      mensagem: 'Assinatura reativada com sucesso. A renovação automática foi restabelecida.',
      usuario: resultado,
    });
  } catch (erro) {
    if (erro instanceof Error && erro.message === 'USUARIO_NAO_ENCONTRADO') {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }
    if (erro instanceof Error && erro.message === 'ASSINATURA_NAO_PODE_SER_REATIVADA') {
      return res.status(400).json({
        erro: 'Não há assinatura cancelada dentro do período vigente para reativar.',
      });
    }

    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao reativar assinatura.' });
  }
}