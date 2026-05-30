# Estudo de Viabilidade Técnica e Proposta de Arquitetura
## Projeto PAP – Sistema Integrado de Monitorização de Diabetes

Este documento apresenta uma análise detalhada de viabilidade técnica, arquitetura de referência e roadmap de desenvolvimento para o **Projeto de Aptidão Profissional (PAP) de Monitorização de Diabetes**. 

---

### 1. Resumo Executivo
O projeto proposto é **altamente viável** e segue as principais tendências de IoT (Internet das Coisas), telessaúde e Inteligência Artificial na medicina moderna. O sistema integra hardware de baixo custo, uma aplicação web/mobile responsiva com múltiplos perfis de utilizador e um assistente inteligente. A implementação pode ser feita utilizando tecnologias modernas, seguras e amplamente documentadas.

---

### 2. Análise de Viabilidade por Componente

```mermaid
graph TD
    subgraph Hardware [1. Dispositivo IoT]
        Sensor[Sensor de Glicose / Simulador] --> ESP32[ESP32 / NodeMCU]
        ESP32 -->|Wi-Fi / HTTPS Protocol| API[Servidor Backend / API REST]
    end

    subgraph Plataforma [2. Aplicação Web/Mobile]
        API --> DB[(Base de Dados Relacional)]
        Admin[Dashboard Administrador] -->|Gere| DB
        Medico[Dashboard Médico] -->|Visualiza Dados de| Pacientes[Dashboard Paciente]
        Pacientes -->|Visualiza Histórico| DB
    end

    subgraph IA [3. Assistente de IA]
        Pacientes -->|Chat & Dúvidas| AIAgent[Assistente Gemini AI]
        AIAgent <-->|Analisa Dados Recentes| DB
    end
```

---

#### Componente 1: Dispositivo de Hardware
O objetivo é recolher dados do glicosímetro e enviá-los em tempo real para a aplicação.

*   **Viabilidade:** **Excelente**.
*   **Microcontrolador Recomendado:** **ESP32** (ou ESP8266/NodeMCU).
    *   *Porquê?* Possui Wi-Fi e Bluetooth integrados, é de baixíssimo custo (aprox. 5€ a 10€) e consome pouca energia. É programável na IDE do Arduino usando C++ ou MicroPython.
*   **Integração com a Máquina de Glicose:**
    *   *Abordagem Escolar/Protótipo:* Máquinas reais de glicose usam protocolos proprietários e interfaces fechadas. Para o âmbito da PAP, a melhor abordagem é **simular** a leitura utilizando um potenciómetro (para variar o valor da glicemia manualmente) ou ler dados simulados de um sensor, conectando o ESP32 a um ecrã OLED para simular o dispositivo de medição real.
*   **Protocolo de Comunicação:**
    *   **HTTPS (REST API - POST Request):** O ESP32 faz uma requisição POST enviando um JSON com o valor medido, o ID do paciente e o timestamp. É a forma mais direta e segura de integração.
    *   *Exemplo de Carga de Dados (JSON):*
        ```json
        {
          "device_id": "ESP32-PAC-001",
          "patient_id": 42,
          "glucose_level": 115,
          "measured_at": "2026-05-26T15:15:00Z"
        }
        ```

---

#### Componente 2: Aplicação Web / Mobile
A plataforma deve gerir três tipos de utilizadores (Paciente, Médico, Administrador).

*   **Viabilidade:** **Excelente**.
*   **Arquitetura Técnica Recomendada:**
    *   **Base de Dados (Database):** PostgreSQL ou MySQL para dados estruturados e relacionais (utilizadores, medições, relações médico-paciente).
    *   **Backend (Servidor/API):** Node.js (Express) ou Python (FastAPI/Flask). FastAPI é excelente se quiserem integrar IA no backend facilmente.
    *   **Frontend (Interface):** Web App Responsiva (HTML5, CSS3, JavaScript) que funciona perfeitamente tanto no computador como no telemóvel (design Mobile-First).
*   **Estrutura de Perfis e Permissões:**
    1.  **Paciente:**
        *   Visualiza os seus dados em gráficos intuitivos (evolução diária/semanal).
        *   Regista manualmente medições se necessário.
        *   Comunica com o assistente de IA.
    2.  **Médico:**
        *   Associa-se a múltiplos pacientes (via código de convite ou painel administrativo).
        *   Visualiza relatórios clínicos dos pacientes associados.
        *   Define limites de alerta (ex: se o paciente tiver >180 mg/dL, destaca a vermelho).
    3.  **Administrador:**
        *   Criação, edição e suspensão de contas.
        *   Auditoria de logs e parametrizações gerais do sistema.

---

#### Componente 3: Assistente de IA (para o Paciente)
Integração de uma Inteligência Artificial para dar apoio contínuo ao paciente.

*   **Viabilidade:** **Excelente** (usando APIs modernas de IA como a do Gemini).
*   **Como Funciona a Integração:**
    *   O frontend envia a pergunta do utilizador para o backend.
    *   O backend recolhe os dados mais recentes de glicose do paciente na base de dados.
    *   O backend constrói um **Prompt Contextualizado** para a API do Gemini.
    *   *Exemplo de Prompt Interno:*
        > "Atuas como um assistente virtual especializado em Diabetes. O utilizador é um paciente que registou os seguintes valores de glicemia nas últimas 24 horas: [95 mg/dL (jejum), 160 mg/dL (pós-prandial), 130 mg/dL]. Ele pergunta: '[Pergunta do Paciente]'. Dá uma resposta empática, informativa e lembra-o sempre de consultar o seu médico em caso de valores anómalos."
*   **Funcionalidades de Destaque para a PAP:**
    *   **Análise de Padrões:** "Notei que a sua glicose costuma subir após as 20h. Que tal avaliar o jantar com o seu médico?"
    *   **Sugestão de Hábitos:** Dicas de alimentação de baixo índice glicémico e exercícios recomendados.
    *   **Apoio Psicológico/Empatia:** O diagnóstico de diabetes exige adaptação constante; a IA pode oferecer mensagens motivadoras.

> [!WARNING]
> **Aviso de Responsabilidade Médica (Crucial para a Apresentação da PAP):**
> A IA **nunca** deve substituir o diagnóstico ou decisão de um médico real. A aplicação deve exibir avisos claros de que as respostas da IA são meramente informativas e de apoio de bem-estar.

---

### 3. Modelo de Dados Proposto (Base de Dados)

Uma base de dados bem estruturada é a espinha dorsal deste projeto. Abaixo está a sugestão de tabelas principais:

```mermaid
erDiagram
    USERS {
        int id PK
        string name
        string email
        string password_hash
        string role "patient | doctor | admin"
        datetime created_at
    }
    
    PATIENTS {
        int user_id PK, FK
        string phone
        date birth_date
        int associated_doctor_id FK
    }

    MEASUREMENTS {
        int id PK
        int patient_id FK
        int glucose_level "mg/dL"
        datetime measured_at
        string source "device | manual"
    }

    AI_CONVERSATIONS {
        int id PK
        int patient_id FK
        string message_user
        string message_ai
        datetime timestamp
    }

    USERS ||--|| PATIENTS : "extensão"
    PATIENTS ||--oQ MEASUREMENTS : "regista"
    USERS ||--oQ PATIENTS : "médico acompanha"
    PATIENTS ||--oQ AI_CONVERSATIONS : "conversa"
```

---

### 4. Requisitos de Segurança e Privacidade
Dado que lidamos com dados de saúde (dados altamente sensíveis sob leis como o RGPD/LGPD):

1.  **Encriptação de Palavras-passe:** Utilizar hashing seguro (como bcrypt ou Argon2) para guardar as credenciais dos utilizadores na base de dados.
2.  **Conexões Seguras:** Comunicação encriptada via HTTPS/SSL entre o hardware (ESP32), a aplicação frontend e o servidor API backend.

---

#### 4.1. Arquitetura de Autenticação e Níveis de Acesso
Para resolver a questão da visibilidade e isolamento dos perfis (Paciente, Médico, Admin), deve-se adotar o princípio de **Defesa em Profundidade**, separando a lógica de visibilidade visual (Frontend) da lógica de controlo de acesso real (Backend).

```mermaid
flowchart TD
    subgraph Frontend [Visibilidade no Frontend - React/Vue/HTML]
        LoginUnified["/login (Página de Login Única)"]
        RegisterPublic["/register (Público: Registo de Pacientes)"]
        DocArea["/doctor/dashboard (Escondido e Protegido)"]
        AdminArea["/admin/dashboard (Totalmente Escondido)"]
    end

    subgraph Backend [Segurança no Backend - API Node.js/Python]
        AuthMiddleware["Middleware de Autenticação (JWT)"]
        RBAC["Verificador de Roles (RBAC)"]
        DB[(Base de Dados)]
    end

    LoginUnified -->|Submete Credenciais| AuthMiddleware
    AuthMiddleware -->|Valida Token & Extrai Role| RBAC
    RBAC -->|Se Paciente| DB
    RBAC -->|Se Médico| DB
    RBAC -->|Se Admin| DB
    
    RegisterPublic -->|Apenas cria Pacientes| DB
```

##### Estratégia de Registo (Sign-up) por Função (Role)
*   **1. Paciente (Acesso Público):**
    *   **Implementação:** A página de registo é pública (ex: `/registar`). No backend, a API correspondente (`POST /api/auth/register`) define de forma fixa (*hardcoded*) que qualquer conta criada através deste endpoint recebe automaticamente o cargo de `"patient"`.
*   **2. Médico (Acesso Restrito):**
    *   *Opção de Convite (Recomendada):* A página de registo de médicos existe mas é oculta (ex: `/registar-medico?token=XYZ`). O utilizador comum não a vê. O registo só é concluído se for fornecido um **Token de Convite** único e de uso único gerado previamente por um Administrador no sistema.
    *   *Opção de Criação Direta:* Não existe página de registo público. A conta do médico é criada manualmente pelo Administrador dentro do painel de administração. O sistema envia um e-mail ao médico com uma senha temporária para o seu primeiro login.
*   **3. Administrador (Totalmente Escondido):**
    *   **Sem Registo Público:** Não existe qualquer formulário ou endpoint público para registar administradores.
    *   **Administrador Inicial (Seed):** O primeiro administrador do sistema é gerado através de um script de linha de comandos (*seed script*) executado diretamente no servidor (ex: `npm run seed:admin`).
    *   **Administradores Subsequentes:** Um administrador já autenticado cria novos administradores através do seu painel administrativo restrito.

##### Proteção de Rotas e Segurança de Dados (Backend-First)
*   **Regra de Ouro:** A segurança de dados **nunca** deve depender apenas de ocultar botões ou rotas no Frontend. Se um utilizador comum digitar manualmente `/admin/dashboard` no navegador, o frontend pode redirecioná-lo de volta para o login. Mas, o mais importante: qualquer pedido que o frontend faça ao backend **deve** conter um token de autenticação (geralmente um **JWT - JSON Web Token**).
*   **Exemplo de Middleware de Rota (Código de Referência Express/Node.js):**
    ```javascript
    // Middleware para verificar se o utilizador é Administrador
    function verificarAdmin(req, res, next) {
        // 1. O token JWT já foi validado e inserido em req.user
        if (req.user && req.user.role === 'admin') {
            next(); // Permite acesso à rota/dados
        } else {
            res.status(403).json({ error: "Acesso Proibido. Apenas administradores." });
        }
    }
    
    // Rota protegida no Backend
    app.get('/api/admin/system-logs', verificarAdmin, (req, res) => {
        res.json({ logs: "Dados confidenciais de segurança..." });
    });
    ```

---

### 5. Roadmap e Próximos Passos Recomendados

Para garantir nota máxima na PAP, sugerimos dividir o desenvolvimento em fases lógicas:

| Fase | Descrição | Duração Estimada |
| :--- | :--- | :--- |
| **Fase 1: Protótipo / PoC** | Criar um protótipo funcional em software para validar a interface dos 3 perfis e a integração da IA com dados simulados. | 2-3 semanas |
| **Fase 2: Hardware Inicial** | Programar o ESP32 para se conectar ao Wi-Fi e enviar valores de teste (via potenciómetro) para a API. | 2 semanas |
| **Fase 3: Backend & BD** | Consolidar a base de dados real e as APIs de autenticação e registo. | 3 semanas |
| **Fase 4: Integração Final** | Unir o ESP32 físico com a aplicação real e afinar o assistente de IA. | 2 semanas |
| **Fase 5: Testes e Relatório** | Escrever a documentação da PAP e testar exaustivamente o sistema. | 3 semanas |

---

> [!TIP]
> **Dica para a Apresentação ao Júri:**
> Apresentar um protótipo visual funcional (Mockup ou App Web interativa) logo no início da avaliação de viabilidade técnica demonstra profissionalismo extremo e capacidade prática incomparável. 
