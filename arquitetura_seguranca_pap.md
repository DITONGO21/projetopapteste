# Dossier de Arquitetura de Segurança & Autenticação
## Projeto PAP – GlucoConnect (Monitorização de Diabetes)

Este guia fornece as respostas técnicas detalhadas às questões críticas de segurança do projeto, pronto para ser integrado no vosso documento escrito da PAP ou utilizado como guião de suporte para a apresentação ao júri.

---

### 1. Stack Tecnológica Recomendada para a PAP

Para garantir robustez técnica, facilidade de desenvolvimento e grande compatibilidade com a integração de Hardware (ESP32) e IA (Gemini API), propomos a seguinte Stack Padrão:

*   **Frontend (Interface):** **React** (ou HTML5/CSS3/JavaScript moderno para uma SPA - Single Page Application responsiva).
*   **Backend (Servidor/API):** **Node.js + Express** (extremamente veloz a processar pedidos HTTP do ESP32 e a integrar com a API do Gemini).
*   **Base de Dados:** **MySQL** (modelo relacional ideal para gerir Utilizadores, Médicos e Medições através de chaves estrangeiras).
*   **Segurança / Sessões:** **JWT (JSON Web Tokens)** + **Bcrypt** (para encriptar palavras-passe).

---

### 2. Respostas Técnicas para o Relatório da PAP

#### Questão 1: Como impedir que um utilizador comum aceda às áreas de médico ou admin, mesmo tentando adivinhar o URL manualmente?
*   **A Resposta para a PAP:**
    A proteção baseia-se na **separação absoluta** entre a rota da interface (Frontend) e a rota dos dados (Backend API).
    *   **No Frontend:** Implementam-se **Route Guards** (Guardas de Rota). Se um paciente digitar `/admin` no navegador, o router do React verifica o estado da sessão local (armazenada em `localStorage` ou `sessionStorage`). Se o perfil ativo não contiver o cargo (`role`) de `"admin"`, a aplicação imediatamente redireciona o utilizador de volta para a página de `/login` ou exibe uma página de Erro 404 (fingindo que a página nem sequer existe, para maior segurança).
    *   **No Backend (O mais importante):** Mesmo que o utilizador consiga contornar o frontend e tente aceder à API diretamente via Postman ou terminal (ex: `GET /api/admin/metrics`), o servidor exige a inclusão do token JWT no cabeçalho do pedido (`Authorization: Bearer <TOKEN>`). O backend desencripta este token e valida a assinatura digital criptográfica. Se o cargo no token for `"patient"`, o servidor bloqueia o pedido com um código **HTTP 403 Forbidden**, sem nunca expor os dados da base de dados.

---

#### Questão 2: Qual a melhor forma de criar contas de médico e admin sem expor essa funcionalidade publicamente?
*   **A Resposta para a PAP:**
    A melhor prática de segurança é a **eliminação total de endpoints públicos de registo** para perfis restritos.
    *   **Criação de Médicos (Aprovisionamento Interno):**
        O registo de médicos é gerido pelo Administrador dentro do painel restrito de gestão.
        1. O administrador insere os dados do médico (Nome, E-mail, Cédula Profissional).
        2. O backend grava o registo na BD com `role = "doctor"` e gera uma palavra-passe aleatória encriptada temporária.
        3. O sistema envia um e-mail automático ao médico com um link de ativação e a senha temporária.
        4. Ao fazer o primeiro login, o médico é forçado a definir uma senha definitiva e segura.
    *   **Criação de Administradores (CLI Seed & Convite):**
        Não existe formulário de registo para novos Admins.
        *   **Admin Inicial:** É criado por linha de comandos diretamente no servidor através de um script de "seeding" (ex: `node seed-admin.js` ou `npm run seed`), inserindo o utilizador principal diretamente na BD de forma segura.
        *   **Admins Seguintes:** Só podem ser criados a partir de dentro do painel de administração por um admin existente já autenticado.

---

#### Questão 3: Devemos ter páginas de login separadas para cada perfil, ou uma única página de login com redirecionamento automático?
*   **A Resposta para a PAP:**
    A melhor solução em termos de experiência de utilizador (UX) e segurança é ter **uma página de login única (ex: `/login`) com redirecionamento automático**.
    *   **Porquê?** 
        1. Ter três páginas de login (ex: `/login-paciente`, `/login-medico`, `/login-admin`) revela a invasores a existência e os caminhos exatos dos portais restritos, facilitando ataques de força bruta.
        2. Uma página única centraliza a autenticação numa única rota segura do backend (`POST /api/auth/login`).
    *   **Como Funciona o Redirecionamento:**
        1. O utilizador insere e-mail e palavra-passe no formulário unificado.
        2. O backend valida as credenciais e devolve um JSON com o token JWT e o cargo (`role`) da conta.
        3. O frontend armazena o token e lê o cargo recebido.
        4. O router do frontend faz o redirecionamento instantâneo consoante o cargo:
            *   Se `role === "patient"` $\rightarrow$ Redireciona para `/dashboard`
            *   Se `role === "doctor"` $\rightarrow$ Redireciona para `/clinical`
            *   Se `role === "admin"` $\rightarrow$ Redireciona para `/system-admin`

---

#### Questão 4: Como proteger as rotas no frontend e no backend em simultâneo?
*   **A Resposta para a PAP:**
    A proteção deve ocorrer de forma coordenada em duas frentes independentes:

##### A. Proteção no Frontend (Controlo Visual - Exemplo React Router)
Define-se uma rota privada genérica (`PrivateRoute`) que envolve as áreas restritas e valida a permissão ativa:
```jsx
// Exemplo React: Componente de Rota Protegida
const PrivateRoute = ({ children, allowedRoles }) => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("userRole"); // "patient" | "doctor" | "admin"

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(userRole)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return children;
};

// Aplicação nas Rotas:
<Route path="/system-admin" element={
    <PrivateRoute allowedRoles={["admin"]}>
        <AdminDashboard />
    </PrivateRoute>
} />
```

##### B. Proteção no Backend (Controlo de Dados Real - Exemplo Node.js/Express Middleware)
O servidor valida criptograficamente o JWT em cada requisição e barra o acesso se o cargo não for compatível com o endpoint:
```javascript
const verificarRole = (rolesPermitidas) => {
    return (req, res, next) => {
        // 1. O middleware de autenticação anterior extraiu o JWT e guardou os dados em req.user
        if (!req.user) {
            return res.status(401).json({ error: "Não autenticado." });
        }
        
        // 2. Verifica se o cargo do utilizador está na lista de permissões da rota
        if (!rolesPermitidas.includes(req.user.role)) {
            return res.status(403).json({ error: "Acesso proibido. Permissões insuficientes." });
        }
        
        next(); // Autorizado! Prossegue para obter os dados da BD
    };
};

// Rota protegida no Backend Node.js
app.get('/api/admin/devices', autenticarJWT, verificarRole(['admin']), (req, res) => {
    // Código para ir ao MySQL buscar a lista de placas ESP32 ativas...
});
```

---

### 3. Síntese para a Apresentação (Pitch do Júri)

> **"Adotámos o padrão de segurança da indústria baseado em RBAC (Controlo de Acesso Baseado em Funções) e tokens JWT assinados criptograficamente. O registo de pacientes é público para facilitar a adesão, mas as contas de médicos e administradores são aprovisionadas de forma interna e controlada, eliminando qualquer porta de entrada pública para invasores. A segurança é reforçada em dupla camada: Route Guards no frontend bloqueiam o acesso visual a intrusos, enquanto Middlewares no backend garantem que nenhuma informação confidencial da base de dados seja enviada sem um token de segurança devidamente autenticado e autorizado."**
