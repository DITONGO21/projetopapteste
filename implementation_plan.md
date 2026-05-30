# Plano de Implementação – GlucoConnect (Backend & Frontend)

Este plano descreve as etapas necessárias para iniciar a transição do protótipo estático para a base de código real da aplicação integrada **GlucoConnect**, composta por uma API Backend em **Node.js (Express)** e uma aplicação Frontend em **React (Vite)**.

---

## User Review Required

> [!IMPORTANT]
> **Base de Dados Local (MySQL vs. SQLite):**
> O vosso plano inicial indica o uso de MySQL. No entanto, para o desenvolvimento e apresentação escolar (PAP), o **SQLite** é altamente recomendado como base inicial pois não requer a instalação de servidores locais (como XAMPP/WampServer), correndo diretamente a partir de um ficheiro local no projeto. O código será estruturado com o ORM **Sequelize**, o que significa que mudar de SQLite para MySQL no futuro exige apenas a alteração de uma linha de configuração!

> [!WARNING]
> **Chave de API do Gemini AI:**
> Para ativar as respostas reais da Inteligência Artificial do Gemini no backend, será necessário criar um ficheiro `.env` com a vossa chave de API da Google AI Studio. Forneceremos uma versão simulada robusta caso a chave de API não esteja configurada, permitindo o funcionamento local sem interrupções.

---

## Open Questions

> [!IMPORTANT]
> **Questões Críticas para o Desenvolvimento:**
> 1. **Instalação do MySQL:** Já têm um servidor MySQL instalado localmente (ex: XAMPP, WampServer, ou MySQL Workbench)? Se sim, qual é a porta e a palavra-passe do vosso utilizador `root`?
> 2. **Opção de Base de Dados para a Apresentação:** Preferem começar o desenvolvimento com SQLite (zero configuração no computador dos professores) e migrar para MySQL na entrega final, ou avançamos já diretamente para a configuração dedicada de MySQL?

---

## Proposed Changes

Propomos dividir a base de código real em duas pastas principais no workspace: `backend/` (servidor de APIs) e `frontend/` (aplicação React).

---

### Componente 1: Backend Server (Node.js + Express)
O backend será responsável por autenticar utilizadores, gravar leituras do dispositivo ESP32, persistir logs e processar os pedidos do Chat de IA.

#### [NEW] [server.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/server.js)
*   Ponto de entrada principal do Express. Configuração de middlewares de CORS, JSON parser e definição de rotas globais.

#### [NEW] [db.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/config/db.js)
*   Instanciação da ligação à base de dados (utilizando Sequelize ORM para suportar MySQL/SQLite de forma transparente).

#### [NEW] [models](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/models/)
*   **[User.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/models/User.js)**: Definição dos campos (id, name, email, password_hash, role: patient/doctor/admin).
*   **[Measurement.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/models/Measurement.js)**: Registos de glicemia (patientId, glucoseLevel, measuredAt, source).
*   **[PatientDoctor.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/models/PatientDoctor.js)**: Relação entre Pacientes e Médicos.

#### [NEW] [middleware](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/middleware/)
*   **[authMiddleware.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/middleware/authMiddleware.js)**: Validador de cabeçalho `Authorization: Bearer <JWT>` e extrator de roles (`req.user.role`).

#### [NEW] [routes](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/routes/)
*   **[authRoutes.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/routes/authRoutes.js)**: Endpoints `/api/auth/register`, `/api/auth/login` e `/api/auth/me`.
*   **[measurementRoutes.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/routes/measurementRoutes.js)**: Endpoints `/api/measurements` (com rota pública `/api/measurements/send` para o ESP32 e rotas autenticadas de consulta).
*   **[aiRoutes.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/routes/aiRoutes.js)**: Rota protegida `/api/ai/chat` que integra com o SDK `@google/generative-ai`.

#### [NEW] [seed.js](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/backend/seed.js)
*   Script CLI para criar as tabelas do zero e inserir automaticamente o administrador de teste (`admin@glucoconnect.pt`), um médico (`doctor@glucoconnect.pt`) e o paciente (`patient@glucoconnect.pt`) com alguns dados de medição.

---

### Componente 2: Frontend App (React + Vite)
Uma aplicação React estruturada e reativa para substituir a nossa mockup estática.

#### [NEW] [Vite App Scaffold](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/frontend/)
*   Inicialização e configuração do React na pasta `/frontend` utilizando `npm create vite@latest`.

#### [NEW] [src/components/](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/frontend/src/components/)
*   Componentes UI modulares: `ESP32Simulator` (o nosso dispositivo de hardware transposto para React), `AIChatBot`, `GlucoseChart` (usando `react-chartjs-2`).

#### [NEW] [src/pages/](file:///c:/Users/L2561/OneDrive/Documentos/teste%20pap/frontend/src/pages/)
*   Estrutura de ecrãs protegidos:
    *   `Login.jsx`: Ecrã unificado de login com redirecionamento.
    *   `PatientDashboard.jsx` / `DoctorDashboard.jsx` / `AdminDashboard.jsx`.

---

## Verification Plan

### Testes Automatizados & Verificação
1.  **Backend Verification:** Iniciar o servidor Express localmente (`node server.js`) e testar os endpoints de autenticação e envio do ESP32 utilizando scripts locais ou ferramenta curl/Postman.
2.  **Frontend Verification:** Iniciar o servidor React (`npm run dev` na pasta `/frontend`) e validar o fluxo completo de login, troca de dashboards e submissão de valores IoT simulados.

### Manual Verification
*   Apresentação local ao utilizador demonstrando o código base montado e estruturado de forma profissional para a PAP.
