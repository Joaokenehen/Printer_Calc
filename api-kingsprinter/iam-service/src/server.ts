import app from './app';
import { sequelize } from './config/database';
import './models/usuario.model';

const PORT = Number(process.env.PORT) || 3001;

async function iniciar() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({alter: true});
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`iam-service rodando na porta ${PORT}`);
    });
  } catch (erro) {
    console.error('Falha ao conectar/sincronizar com o MySQL:', erro);
    process.exit(1);
  }
}

iniciar();