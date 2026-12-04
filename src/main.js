import "./style.css";

const app = document.querySelector("#app");

let token = sessionStorage.getItem("token");

function mostrarLogin() {
  app.innerHTML = `
    <main class="login-container">
      <section class="apresentacao">
        <div class="logo">♥</div>
        <span class="etiqueta">PROJETO SOCIAL</span>
        <h1>Amar ao Próximo</h1>
        <p>Sistema de Gestão de Doações</p>
        <div class="frase">
          Solidariedade que transforma vidas.
        </div>
      </section>

      <section class="login-area">
        <form id="login-form" class="login-card">
          <span class="etiqueta">ACESSO AO SISTEMA</span>
          <h2>Bem-vindo!</h2>
          <p>Informe suas credenciais para continuar.</p>

          <label for="email">E-mail</label>
          <input id="email" type="email"
            placeholder="Digite seu e-mail"
            autocomplete="username" required>

          <label for="senha">Senha</label>
          <input id="senha" type="password"
            placeholder="Digite sua senha"
            autocomplete="current-password" required>

          <label class="mostrar-senha">
            <input type="checkbox" id="mostrar">
            Mostrar senha
          </label>

          <button type="submit" id="entrar">
            Entrar no sistema
          </button>

          <div id="mensagem" role="status"></div>

          <footer>Amar ao Próximo • Projeto acadêmico</footer>
        </form>
      </section>
    </main>
  `;

  document.querySelector("#mostrar").onchange = (e) => {
    document.querySelector("#senha").type = e.target.checked ? "text" : "password";
  };

  document.querySelector("#login-form").onsubmit = realizarLogin;
}

async function realizarLogin(evento) {
  evento.preventDefault();

  const mensagem = document.querySelector("#mensagem");
  const botao = document.querySelector("#entrar");

  botao.disabled = true;
  botao.textContent = "Entrando...";
  mensagem.textContent = "";

  try {
    const resposta = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: document.querySelector("#email").value,
        senha: document.querySelector("#senha").value,
      }),
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.mensagem);
    }

    token = dados.token;
    sessionStorage.setItem("token", token);

    mostrarPainel(dados.usuario);
  } catch (erro) {
    mensagem.textContent = erro.message;
  } finally {
    botao.disabled = false;
    botao.textContent = "Entrar no sistema";
  }
}

function mostrarPainel(usuario) {
  app.innerHTML = `
    <div class="dashboard">
      <aside class="sidebar">
        <div class="marca">♥ Amar ao Próximo</div>
        <small>GESTÃO DE DOAÇÕES</small>

        <nav>
          <button id="inicio">Visão geral</button>
          <button id="doadores">Doadores</button>
        </nav>

        <button id="sair" class="sair">
          Sair do sistema
        </button>
      </aside>

      <main class="conteudo">
        <header class="topbar">
          <span>Painel administrativo</span>
          <strong id="usuario"></strong>
        </header>

        <section id="pagina"></section>
      </main>
    </div>
  `;

  document.querySelector("#usuario").textContent = usuario.nome;

  document.querySelector("#inicio").onclick = mostrarInicio;
  document.querySelector("#doadores").onclick = listarDoadores;
  document.querySelector("#sair").onclick = sair;

  mostrarInicio();
}

function mostrarInicio() {
  document.querySelector("#pagina").innerHTML = `
    <h1>Bem-vindo ao Amar ao Próximo!</h1>
    <p>Gerencie as atividades do projeto social.</p>

    <div class="cards">
      <article class="card">
        <small>SEGURANÇA</small>
        <h3>Sessão autenticada</h3>
        <p>Autenticação JWT ativa.</p>
      </article>

      <article class="card">
        <small>BANCO DE DADOS</small>
        <h3>MySQL</h3>
        <p>Gestão de informações do projeto.</p>
      </article>

      <article class="card">
        <small>CADASTROS</small>
        <h3>Doadores</h3>
        <p>Consulte os doadores cadastrados.</p>
      </article>
    </div>
  `;
}

async function listarDoadores() {
  const pagina = document.querySelector("#pagina");

  pagina.innerHTML = `
    <h1>Doadores</h1>
    <p>Consulta de doadores cadastrados.</p>
    <div class="card" id="lista">Carregando...</div>
  `;

  try {
    const resposta = await fetch("/api/doadores", {
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    if (resposta.status === 401) {
      sair();
      return;
    }

    if (!resposta.ok) {
      throw new Error("Erro ao consultar doadores.");
    }

    const dados = await resposta.json();
    const lista = document.querySelector("#lista");

    if (!lista) return;

    lista.textContent = "";

    if (!dados.length) {
      lista.textContent = "Nenhum doador cadastrado.";
      return;
    }

    const tabela = document.createElement("table");
    const colunas = Object.keys(dados[0]);

    const cabecalho = tabela.createTHead().insertRow();

    colunas.forEach((coluna) => {
      const th = document.createElement("th");
      th.textContent = coluna.replaceAll("_", " ");
      cabecalho.appendChild(th);
    });

    const corpo = tabela.createTBody();

    dados.forEach((doador) => {
      const linha = corpo.insertRow();

      colunas.forEach((coluna) => {
        linha.insertCell().textContent = doador[coluna] ?? "-";
      });
    });

    lista.appendChild(tabela);
  } catch (erro) {
    const lista = document.querySelector("#lista");
    if (lista) lista.textContent = erro.message;
  }
}

function sair() {
  sessionStorage.removeItem("token");
  token = null;
  mostrarLogin();
}

async function iniciar() {
  if (!token) {
    mostrarLogin();
    return;
  }

  try {
    const resposta = await fetch("/api/me", {
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    if (!resposta.ok) {
      sair();
      return;
    }

    const dados = await resposta.json();
    mostrarPainel(dados.usuario);
  } catch {
    sair();
  }
}

iniciar();
