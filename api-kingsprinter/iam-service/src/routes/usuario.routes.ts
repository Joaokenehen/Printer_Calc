import { Router } from 'express';
import {
  criarUsuarioController,
  listarUsuariosController,
  loginController,
  perfilController,
  alterarPapelController,
  validarAcessoProController,
  alterarAssinaturaController,
  esqueciSenhaController,
  redefinirSenhaController,
  cancelarAssinaturaPropria,
  reativarAssinaturaPropria,
} from '../controllers/usuario.controller';
import { autenticarToken, autorizarPapeis, exigirAssinaturaAtiva } from '../middlewares/auth.middleware';
import { limiteEsqueciSenha, limiteRedefinirSenha } from '../middlewares/rate_limit.middleware';

const usuarioRoutes = Router();

// Rotas públicas
usuarioRoutes.post('/usuarios', criarUsuarioController);
usuarioRoutes.post('/login', loginController);
usuarioRoutes.post('/esqueci-senha',limiteEsqueciSenha, esqueciSenhaController);
usuarioRoutes.post('/redefinir-senha',limiteRedefinirSenha, redefinirSenhaController);

// Qualquer usuário autenticado
usuarioRoutes.get('/me', autenticarToken, perfilController);
usuarioRoutes.patch('/me/assinatura/cancelar', autenticarToken, cancelarAssinaturaPropria);
usuarioRoutes.patch('/me/assinatura/reativar', autenticarToken, reativarAssinaturaPropria);

// Somente administradores
usuarioRoutes.get('/usuarios', autenticarToken, autorizarPapeis('admin'), listarUsuariosController);
usuarioRoutes.patch('/usuarios/:id/papel', autenticarToken, autorizarPapeis('admin'), alterarPapelController);
usuarioRoutes.patch('/usuarios/:id/assinatura', autenticarToken, autorizarPapeis('admin'), alterarAssinaturaController);
usuarioRoutes.get('/pro/teste', autenticarToken, exigirAssinaturaAtiva, validarAcessoProController);

export default usuarioRoutes;