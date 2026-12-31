import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';

export type PapelUsuario = 'usuario' | 'admin';
export type PlanoUsuario = 'gratuito' | 'pro';
export type StatusAssinatura = 'inativa' | 'ativa' | 'cancelada' | 'expirada';

export class Usuario extends Model<InferAttributes<Usuario>, InferCreationAttributes<Usuario>> {
  declare id: CreationOptional<number>;
  declare nome: string;
  declare email: string;
  declare senha_hash: string;
  declare criado_em: CreationOptional<Date>;
  declare atualizado_em: CreationOptional<Date>;
  declare papel: CreationOptional<PapelUsuario>;
  declare plano: CreationOptional<PlanoUsuario>;
  declare status_assinatura: CreationOptional<StatusAssinatura>;
  declare assinatura_expira_em: CreationOptional<Date | null>;
  declare token_recuperacao_hash: CreationOptional<string | null>;
  declare token_recuperacao_expira_em: CreationOptional<Date | null>;
  declare tentativas_recuperacao: CreationOptional<number>;
}

Usuario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(160),
      allowNull: false,
      unique: true,
    },
    senha_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    papel: {
        type: DataTypes.ENUM('usuario', 'admin'),
        allowNull: false,
        defaultValue: 'usuario',
    },
    plano: {
        type: DataTypes.ENUM('gratuito', 'pro'),
        allowNull: false,
        defaultValue: 'gratuito',
    },
    status_assinatura: {
        type: DataTypes.ENUM('inativa', 'ativa', 'cancelada', 'expirada'),
        allowNull: false,
        defaultValue: 'inativa',
    },
    assinatura_expira_em: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
    },
    token_recuperacao_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      defaultValue: null,
    },
    token_recuperacao_expira_em: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    tentativas_recuperacao: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    criado_em: DataTypes.DATE,
    atualizado_em: DataTypes.DATE,
  },
  
  {
    sequelize,
    tableName: 'usuarios',
    createdAt: 'criado_em',
    updatedAt: 'atualizado_em',
  }
);