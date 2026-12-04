import "dotenv/config";
import express from "express";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const app = express();

app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true,
});

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET não configurado.");
}

// Verificação da API
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Amar ao Próximo",
    hora: new Date().toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      dateStyle: "short",
      timeStyle: "medium",
    }),
  });
});

// Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, senha } = req.body || {};

    if (typeof email !== "string" || typeof senha !== "string" || !email || !senha) {
      return res.status(400).json({
        mensagem: "Informe o e-mail e a senha.",
      });
    }

    const [usuarios] = await db.execute("SELECT * FROM usuario WHERE email = ?", [email]);

    const usuario = usuarios[0];

    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
      return res.status(401).json({
        mensagem: "E-mail ou senha inválidos.",
      });
    }

    const token = jwt.sign(
      {
        id: usuario.id_usuario,
        nome: usuario.nome,
        email: usuario.email,
      },
      JWT_SECRET,
      {
        expiresIn: "2h",
        algorithm: "HS256",
      },
    );

    res.json({
      mensagem: "Login realizado com sucesso!",
      token,
      usuario: {
        id: usuario.id_usuario,
        nome: usuario.nome,
        email: usuario.email,
      },
    });
  } catch (erro) {
    console.error(erro);

    res.status(500).json({
      mensagem: "Erro interno no servidor.",
    });
  }
});

// Validação do token JWT
function autenticar(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      mensagem: "Token não informado.",
    });
  }

  const token = authorization.split(" ")[1];

  try {
    req.usuario = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
    });

    next();
  } catch {
    res.status(401).json({
      mensagem: "Token inválido ou expirado.",
    });
  }
}

// Rota protegida
app.get("/api/me", autenticar, (req, res) => {
  res.json({
    usuario: req.usuario,
  });
});

// Consulta protegida de doadores
app.get("/api/doadores", autenticar, async (req, res) => {
  try {
    const [doadores] = await db.execute("SELECT * FROM doador");

    res.json(doadores);
  } catch (erro) {
    console.error(erro);

    res.status(500).json({
      mensagem: "Erro ao consultar doadores.",
    });
  }
});

// Inicialização do servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, "127.0.0.1", () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
