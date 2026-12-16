import { Router } from 'express';
import {
  criarUsuarioController,
  listarUsuariosController,
  loginController,
  perfilController,
  alterarPapelController,
  validarAcessoProController,
  alterarAssinaturaController,
} from '../controllers/usuario.controller';
import { autenticarToken, autorizarPapeis, exigirAssinaturaAtiva } from '../middlewares/auth.middleware';

const usuarioRoutes = Router();

// Rotas públicas
usuarioRoutes.post('/usuarios', criarUsuarioController);
usuarioRoutes.post('/login', loginController);

// Qualquer usuário autenticado
usuarioRoutes.get('/me', autenticarToken, perfilController);

// Somente administradores
usuarioRoutes.get('/usuarios', autenticarToken, autorizarPapeis('admin'), listarUsuariosController);
usuarioRoutes.patch('/usuarios/:id/papel', autenticarToken, autorizarPapeis('admin'), alterarPapelController);
usuarioRoutes.patch('/usuarios/:id/assinatura', autenticarToken, autorizarPapeis('admin'), alterarAssinaturaController);
usuarioRoutes.get('/pro/teste', autenticarToken, exigirAssinaturaAtiva, validarAcessoProController);

export default usuarioRoutes;