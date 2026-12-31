import express from 'express';
import cors from 'cors';
import usuarioRoutes from './routes/usuario.routes';

const app = express();

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({
    servico: 'iam-service',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use(usuarioRoutes);

export default app;