export async function enviarEmailRecuperacao(email: string, token: string): Promise<void> {
  const urlFrontend = process.env.FRONTEND_URL || 'http://localhost:5173';
  const linkRecuperacao = `${urlFrontend}/redefinir-senha?token=${token}`;

  // TODO: substituir pelo provedor real (Resend, Nodemailer, Brevo, etc.)
  console.log('=== [DEV] E-MAIL DE RECUPERAÇÃO ===');
  console.log(`Para: ${email}`);
  console.log(`Token: ${token}`);
  console.log(`Link: ${linkRecuperacao}`);
  console.log('===================================');
}