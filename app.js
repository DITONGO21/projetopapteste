/* ==========================================
   GlucoConnect - Lógica da Aplicação (Engine)
   ========================================== */

// 1. DADOS INICIAIS SIMULADOS (ESTADO DA APLICAÇÃO)
let measurements = [
    { id: 1, timestamp: "2026-05-25 08:30", glucose: 95, source: "Dispositivo (ESP32)", status: "Estável" },
    { id: 2, timestamp: "2026-05-25 13:15", glucose: 145, source: "Manual", status: "Moderado" },
    { id: 3, timestamp: "2026-05-25 19:00", glucose: 110, source: "Dispositivo (ESP32)", status: "Estável" },
    { id: 4, timestamp: "2026-05-26 07:45", glucose: 122, source: "Dispositivo (ESP32)", status: "Estável" },
    { id: 5, timestamp: "2026-05-26 12:30", glucose: 115, source: "Dispositivo (ESP32)", status: "Estável" }
];

let glucoseChart = null;

// 2. INICIALIZAÇÃO DA APLICAÇÃO
document.addEventListener("DOMContentLoaded", () => {
    // Inicializar Tabela de Histórico
    renderHistoryTable();

    // Inicializar Gráfico
    initGlucoseChart();

    // Atualizar Métricas nos Painéis
    updateAllMetrics();

    // Adicionar log inicial de inicialização
    addAdminLog("Sistema GlucoConnect iniciado com sucesso. Escuta ativada na porta :443 (HTTPS).", "text-green");
    
    // Atualizar LCD do simulador
    updateSimulatorValue(115);
});

// 3. SELETOR DE PERFIS (ROLE SWITCHING)
function switchRole(role) {
    // Remover classe ativa de todos os botões
    document.querySelectorAll(".role-btn").forEach(btn => btn.classList.remove("active"));
    
    // Ocultar todas as views
    document.querySelectorAll(".dashboard-view").forEach(view => view.classList.remove("active"));
    
    // Ativar botão e view correspondentes
    if (role === 'patient') {
        document.getElementById("btn-patient").classList.add("active");
        document.getElementById("view-patient").classList.add("active");
        // Re-renderizar o gráfico para recalcular o tamanho responsivo
        setTimeout(() => {
            if (glucoseChart) glucoseChart.resize();
        }, 100);
    } else if (role === 'doctor') {
        document.getElementById("btn-doctor").classList.add("active");
        document.getElementById("view-doctor").classList.add("active");
    } else if (role === 'admin') {
        document.getElementById("btn-admin").classList.add("active");
        document.getElementById("view-admin").classList.add("active");
    }
}

// 4. CLASSIFICADOR DE GLICEMIA (mg/dL)
function getGlucoseStatus(value) {
    const val = parseInt(value);
    if (val < 70) {
        return { label: "HIPOGLICEMIA", class: "status-danger", tag: "tag-danger", desc: "Açúcar muito baixo! Aja imediatamente." };
    } else if (val >= 70 && val <= 130) {
        return { label: "ESTÁVEL", class: "status-normal", tag: "tag-normal", desc: "Valor dentro da faixa ideal pré-prandial." };
    } else if (val > 130 && val <= 180) {
        return { label: "MODERADO", class: "status-warning", tag: "tag-warning", desc: "Valor levemente elevado (aceitável pós-refeição)." };
    } else {
        return { label: "HIPERGLICEMIA", class: "status-danger", tag: "tag-danger", desc: "Açúcar elevado! Beba água e consulte o médico se persistir." };
    }
}

// 5. ATUALIZAR MOCKUP DO DISPOSITIVO (ESP32)
function updateSimulatorValue(value) {
    document.getElementById("slider-val").innerText = `${value} mg/dL`;
    const screenNum = document.getElementById("screen-num");
    screenNum.innerText = value;
    
    const statusInfo = getGlucoseStatus(value);
    const screenStatus = document.getElementById("screen-status");
    
    // Atualizar texto e classe no LCD do aparelho
    screenStatus.innerText = statusInfo.label;
    screenStatus.className = `screen-status ${statusInfo.class}`;
    
    // Animação de brilho no LCD com base no valor
    if (statusInfo.label === "ESTÁVEL") {
        screenNum.style.color = "#14b8a6";
    } else if (statusInfo.label === "MODERADO") {
        screenNum.style.color = "#f59e0b";
    } else {
        screenNum.style.color = "#ef4444";
    }
}

// 6. SIMULAR O ENVIO DOS DADOS DO HARDWARE (HTTP POST)
function simulateDeviceSend() {
    const value = parseInt(document.getElementById("glucose-slider").value);
    const btn = document.getElementById("btn-simulate-send");
    const feedback = document.getElementById("sim-feedback");
    
    // Desativar botão temporariamente para simular latência de rede
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin-slow"></i> A enviar via Wi-Fi...`;
    feedback.innerText = "ESP32 a codificar JSON e a enviar cabeçalhos HTTP POST...";

    setTimeout(() => {
        // Criar data/hora atual
        const now = new Date();
        const formattedDate = now.getFullYear() + "-" + 
            String(now.getMonth() + 1).padStart(2, '0') + "-" + 
            String(now.getDate()).padStart(2, '0') + " " + 
            String(now.getHours()).padStart(2, '0') + ":" + 
            String(now.getMinutes()).padStart(2, '0');
        
        const statusInfo = getGlucoseStatus(value);
        
        // Criar nova medição
        const newReading = {
            id: measurements.length + 1,
            timestamp: formattedDate,
            glucose: value,
            source: "Dispositivo (ESP32)",
            status: statusInfo.label
        };
        
        // Adicionar ao topo da lista de medições
        measurements.unshift(newReading);
        
        // Atualizar os componentes visuais
        renderHistoryTable();
        updateGlucoseChart();
        updateAllMetrics();
        
        // Registos na consola de administração (Simulação de Backend API Logs)
        addAdminLog(`RECEIVE: POST /api/v1/measurements de ESP32_MAC_001. payload={"patient_id":42,"glucose":${value},"source":"iot"}. HTTP/1.1 201 Created.`, "text-green");
        
        // Se o valor for perigoso, adicionar alertas clínicos
        if (statusInfo.label === "HIPOGLICEMIA" || statusInfo.label === "HIPERGLICEMIA") {
            addAdminLog(`[ALERTA CLÍNICO] Paciente Breno Silva registou valor fora do limite seguro: ${value} mg/dL. Notificação push enviada ao médico.`, "log-line");
            triggerClinicalDoctorAlert(value, statusInfo);
        } else {
            // Limpar alertas no painel médico se o paciente voltou ao normal
            clearClinicalDoctorAlert();
        }

        // Feedback de sucesso no simulador
        btn.disabled = false;
        btn.innerHTML = `<i class="fa-solid fa-check"></i> Enviado com sucesso!`;
        feedback.innerHTML = `<strong style="color: var(--success);">Código HTTP 201:</strong> Dados gravados na BD em tempo real.`;
        
        // Feedback sonoro opcional ou visual de piscar
        const screen = document.querySelector(".device-screen");
        screen.style.animation = "pulse 0.5s ease 2";
        setTimeout(() => screen.style.animation = "", 1000);

        // Resetar texto do botão após 2 segundos
        setTimeout(() => {
            btn.innerHTML = `<i class="fa-solid fa-wifi"></i> Enviar Medição (HTTP POST)`;
            feedback.innerText = "Arraste o slider para simular o teste de sangue e clique no botão acima para enviar os dados.";
        }, 3000);

    }, 1200); // 1.2 segundos de simulação de rede
}

// 7. RENDERIZAR TABELA DE HISTÓRICO
function renderHistoryTable() {
    const tbody = document.getElementById("history-table-body");
    tbody.innerHTML = "";
    
    measurements.forEach(m => {
        const statusInfo = getGlucoseStatus(m.glucose);
        const row = document.createElement("tr");
        
        row.innerHTML = `
            <td><strong>${m.timestamp}</strong></td>
            <td><span style="font-family: var(--font-heading); font-weight: 700; font-size: 16px;">${m.glucose}</span> <span class="unit" style="font-size: 12px; color: var(--text-muted);">mg/dL</span></td>
            <td><span class="status-tag ${statusInfo.tag}">${m.status}</span></td>
            <td><i class="${m.source.includes('ESP32') ? 'fa-solid fa-microchip' : 'fa-solid fa-pen'}"></i> ${m.source}</td>
            <td>
                <button class="btn-text-only" onclick="deleteMeasurement(${m.id})" style="color: var(--danger); font-size: 12px;">
                    <i class="fa-solid fa-trash"></i> Eliminar
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Eliminar um registo
function deleteMeasurement(id) {
    if (confirm("Tem a certeza que deseja eliminar esta medição?")) {
        measurements = measurements.filter(m => m.id !== id);
        renderHistoryTable();
        updateGlucoseChart();
        updateAllMetrics();
        addAdminLog(`DELETE: /api/v1/measurements/${id} executado pelo utilizador. Registo removido.`, "text-muted");
    }
}

// 8. ATUALIZAR MÉTRICAS NOS CARTÕES E OUTRAS VIEWS
function updateAllMetrics() {
    if (measurements.length === 0) return;
    
    // Última medição
    const last = measurements[0];
    document.getElementById("metric-last-val").innerHTML = `${last.glucose} <span class="unit">mg/dL</span>`;
    document.getElementById("metric-last-time").innerHTML = `<i class="fa-regular fa-clock"></i> Último envio: ${last.timestamp.split(' ')[1]}`;
    
    // Média diária
    const sum = measurements.reduce((acc, m) => acc + m.glucose, 0);
    const avg = Math.round(sum / measurements.length);
    document.getElementById("metric-avg-val").innerHTML = `${avg} <span class="unit">mg/dL</span>`;

    // Atualizar badge do estado de saúde do Paciente
    const statusInfo = getGlucoseStatus(last.glucose);
    const patientBadge = document.getElementById("patient-status-badge");
    
    if (statusInfo.label === "ESTÁVEL") {
        patientBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Valores Controlados`;
        patientBadge.className = "quick-status-badge status-normal";
    } else if (statusInfo.label === "MODERADO") {
        patientBadge.innerHTML = `<i class="fa-solid fa-circle-info"></i> Atenção Ligeira`;
        patientBadge.className = "quick-status-badge status-warning";
    } else {
        patientBadge.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> Alerta de Saúde`;
        patientBadge.className = "quick-status-badge status-danger";
    }

    // --- PAINEL DO MÉDICO ---
    document.getElementById("doc-breno-last-val").innerText = `${last.glucose} mg/dL`;
    document.getElementById("doc-breno-avg-val").innerText = `${avg} mg/dL`;
    document.getElementById("doc-breno-last-time").innerText = `${last.timestamp.split(' ')[1]}`;
    
    const docTag = document.getElementById("doc-breno-status-tag");
    docTag.innerText = statusInfo.label;
    docTag.className = `status-tag ${statusInfo.tag}`;
}

// 9. GERIR ALERTAS CRÍTICOS NO PAINEL DO MÉDICO
function triggerClinicalDoctorAlert(value, status) {
    const row = document.getElementById("doc-patient-row-breno");
    row.className = "alert-row";
    
    const alertName = document.getElementById("doc-alert-name");
    alertName.innerText = "Breno Silva";
    alertName.style.color = "var(--danger)";
    
    const badge = document.querySelector(".doc-banner .quick-status-badge");
    badge.className = "quick-status-badge status-danger";
    badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation animate-pulse"></i> 1 Emergência Ativa`;
}

function clearClinicalDoctorAlert() {
    const row = document.getElementById("doc-patient-row-breno");
    row.className = "";
    
    const alertName = document.getElementById("doc-alert-name");
    alertName.innerText = "Nenhum";
    alertName.style.color = "inherit";
    
    const badge = document.querySelector(".doc-banner .quick-status-badge");
    badge.className = "quick-status-badge status-warning";
    badge.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> 1 Paciente em Alerta`;
}

// 10. INTEGRAÇÃO E RENDERIZAÇÃO DO GRÁFICO (CHART.JS)
function initGlucoseChart() {
    const ctx = document.getElementById('glucoseChart').getContext('2d');
    
    // Inverter as medições para mostrar em ordem cronológica (esquerda para a direita)
    const reversedData = [...measurements].reverse();
    
    const labels = reversedData.map(m => m.timestamp.split(' ')[1]); // Apenas hora
    const dataPoints = reversedData.map(m => m.glucose);
    
    glucoseChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Glicemia (mg/dL)',
                data: dataPoints,
                borderColor: '#14b8a6',
                borderWidth: 3,
                backgroundColor: 'rgba(20, 184, 166, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#14b8a6',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 6,
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleColor: '#94a3b8',
                    bodyColor: '#fff',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return `${context.parsed.y} mg/dL`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    min: 40,
                    max: 280,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#64748b'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#64748b'
                    }
                }
            }
        }
    });
}

function updateGlucoseChart() {
    if (!glucoseChart) return;
    
    const reversedData = [...measurements].reverse();
    
    glucoseChart.data.labels = reversedData.map(m => m.timestamp.split(' ')[1]);
    glucoseChart.data.datasets[0].data = reversedData.map(m => m.glucose);
    glucoseChart.update();
}

// 11. SISTEMA DE LOGS DO ADMINISTRADOR
function addAdminLog(message, styleClass = "") {
    const consoleLogs = document.getElementById("admin-log-console");
    if (!consoleLogs) return;
    
    const now = new Date();
    const timeStr = String(now.getHours()).padStart(2, '0') + ":" + 
                    String(now.getMinutes()).padStart(2, '0') + ":" + 
                    String(now.getSeconds()).padStart(2, '0');
    
    const logLine = document.createElement("div");
    logLine.className = `log-line ${styleClass}`;
    logLine.innerHTML = `<span style="color:#64748b;">[${timeStr}]</span> ${message}`;
    
    consoleLogs.appendChild(logLine);
    consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

// 12. ASSISTENTE DE IA (GLUCOAI) - MOTOR DE CONVERSA
function sendUserMessage() {
    const input = document.getElementById("ai-user-input");
    const userText = input.value.trim();
    if (userText === "") return;
    
    // Adicionar mensagem do utilizador
    appendChatMessage(userText, "user");
    input.value = "";
    
    // Simular resposta da IA
    simulateAIResponse(userText);
}

function appendChatMessage(text, sender) {
    const chatContainer = document.getElementById("chat-messages");
    const msg = document.createElement("div");
    msg.className = `chat-message ${sender === 'user' ? 'user' : 'system'}`;
    
    msg.innerHTML = `<div class="message-content"><p>${text}</p></div>`;
    chatContainer.appendChild(msg);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Atalhos de perguntas rápidas
function askAISuggestion(type) {
    let questionText = "";
    const lastValue = measurements[0] ? measurements[0].glucose : 115;
    
    if (type === 'diet') {
        questionText = `O meu valor de glicose agora é ${lastValue} mg/dL. Que pequeno-almoço me sugeres para ajudar a manter o valor estável?`;
    } else if (type === 'exercise') {
        questionText = `Com a minha leitura atual de ${lastValue} mg/dL, é seguro eu praticar desporto agora ou devo esperar?`;
    } else if (type === 'analysis') {
        questionText = `Podes fazer uma análise detalhada sobre o meu valor atual de ${lastValue} mg/dL e dizer-me se está tudo bem?`;
    }
    
    appendChatMessage(questionText, "user");
    simulateAIResponse(questionText, type);
}

// Gerador de Respostas Contextuais (Simulador Inteligente de LLM)
function simulateAIResponse(query, forceType = null) {
    const chatContainer = document.getElementById("chat-messages");
    
    // Criar elemento de loading
    const loadingMsg = document.createElement("div");
    loadingMsg.className = "chat-message system loading";
    loadingMsg.id = "ai-loading";
    loadingMsg.innerHTML = `<div class="message-content"><p><em><i class="fa-solid fa-circle-notch animate-spin-slow"></i> GlucoAI está a analisar o teu perfil...</em></p></div>`;
    chatContainer.appendChild(loadingMsg);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    // Obter o contexto real do paciente (última glicose)
    const lastVal = measurements[0] ? measurements[0].glucose : 115;
    const status = getGlucoseStatus(lastVal);

    // Resposta contextual baseada na inteligência clínica
    let responseText = "";

    setTimeout(() => {
        // Remover loading
        const loader = document.getElementById("ai-loading");
        if (loader) loader.remove();

        const lowValAdvice = `🔴 **Aviso de Hipoglicemia (açúcar perigosamente baixo)!** Tens **${lastVal} mg/dL**.\n\nAplica a **Regra dos 15-15**:\n1. Consome **15g de hidratos de carbono simples** (ex: meio copo de sumo de laranja, 1 colher de sopa de açúcar dissolvida em água ou 3 rebuçados).\n2. Descansa e aguarda **15 minutos**.\n3. Mede novamente com o teu dispositivo IoT.\n\n*Por favor, não pratiques exercício agora e mantém Dr. Carlos Antunes informado caso os valores não subam.*`;
        
        const highValAdvice = `⚠️ **Alerta de Hiperglicemia (açúcar muito elevado)!** A tua medição registou **${lastVal} mg/dL**.\n\n**O que deves fazer:**\n1. **Hidrata-te:** Beba bastante água (2 a 3 copos grandes) imediatamente para ajudar os rins a filtrar o excesso de glicose.\n2. **Evita qualquer tipo de hidrato de carbono** nas próximas horas.\n3. **Caminhada Leve:** Se te sentires bem e não tiveres sintomas graves (como náuseas), faz uma caminhada suave de 15 minutos para ajudar os músculos a queimar glicose.\n4. **Administração de Insulina:** Se tens dose de correção prescrita pelo Dr. Carlos, avalia a aplicação.\n\n*Nota: Se sentires tonturas intensas ou náuseas, contacta a linha de saúde SNS24.*`;

        // Analisar tipo de pergunta
        if (forceType === 'diet' || query.toLowerCase().includes('pequeno') || query.toLowerCase().includes('comer') || query.toLowerCase().includes('aliment') || query.toLowerCase().includes('dieta')) {
            if (status.label === "HIPOGLICEMIA") {
                responseText = lowValAdvice;
            } else if (status.label === "HIPERGLICEMIA") {
                responseText = `Como o teu valor atual é elevado (**${lastVal} mg/dL**), deves evitar ao máximo açúcares e hidratos refinados (pão branco, bolachas). \n\n**Sugestão de Refeição Low-Carb:**\n- Chá sem açúcar ou café.\n- Ovos mexidos com espinafres ou um punhado pequeno de frutos secos (nozes/amêndoas).\n- Queijo fresco ou iogurte grego natural (sem açúcar).\n\nEstes alimentos fornecem proteínas e gorduras saudáveis sem causar picos na tua glicose!`;
            } else {
                responseText = `Com o teu valor excelente de **${lastVal} mg/dL** (estável), tens mais flexibilidade. \n\n**Sugestão de Pequeno-Almoço Saudável:**\n- **Opção rica em fibra:** Papas de aveia com sementes de chia e uma pitada de canela (a canela ajuda a manter a sensibilidade à insulina).\n- **Opção Salgada:** Uma fatia de pão de centeio ou integral com abacate e um ovo cozido.\n- **Bebida:** Chá verde ou água infundida com limão.\n\nA fibra destes alimentos garante uma absorção lenta dos hidratos de carbono, prevenindo subidas bruscas nas próximas horas!`;
            }
        } 
        else if (forceType === 'exercise' || query.toLowerCase().includes('exercicio') || query.toLowerCase().includes('desporto') || query.toLowerCase().includes('treino') || query.toLowerCase().includes('correr')) {
            if (status.label === "HIPOGLICEMIA") {
                responseText = `🔴 **Exercício Não Recomendado!** Com o valor de **${lastVal} mg/dL**, fazer esforço físico pode agravar a hipoglicemia drasticamente. Come primeiro 15g de hidratos rápidos, espera subir acima de 100 mg/dL e só depois treina com segurança.`;
            } else if (status.label === "HIPERGLICEMIA") {
                responseText = `⚠️ **Exercício com Cuidado!** Tens **${lastVal} mg/dL**. \n- Se o valor estiver acima de 250 mg/dL, **não deves fazer treinos intensos**, pois o corpo pode começar a queimar gordura para obter energia, produzindo cetonas perigosas.\n- Se estiver entre 180 e 250 mg/dL, podes fazer um treino de intensidade muito leve a moderada (ex: caminhada), monitorizando os sintomas. Beba muita água antes de começar!`;
            } else {
                responseText = `🟢 **Luz Verde para o Treino!** O teu valor está espetacular (**${lastVal} mg/dL**). Fazer exercício agora é uma ótima forma de manter a tua sensibilidade à insulina alta. \n\n**Recomendações:**\n- Se o treino durar mais de 45 minutos, leva contigo um hidrato rápido (ex: uma banana ou gel de glicose) por precaução.\n- Mede novamente após o treino utilizando a tua placa de rede para ver a evolução. Bom treino!`;
            }
        } 
        else if (forceType === 'analysis' || query.toLowerCase().includes('analis') || query.toLowerCase().includes('como estou') || query.toLowerCase().includes('meu valor')) {
            responseText = `🔍 **Análise do teu Perfil de Glicose:**\n\n- **Valor Atual:** **${lastVal} mg/dL** (${status.label}).\n- **O que significa:** ${status.desc}\n- **Origem do Dado:** O último envio foi feito automaticamente pelo teu dispositivo de rede IoT às ${measurements[0] ? measurements[0].timestamp.split(' ')[1] : 'instantes'}.\n- **Tendência:** A tua média nas últimas medições está em **${Math.round(measurements.reduce((a,b)=>a+b.glucose,0)/measurements.length)} mg/dL**, o que indica um bom controlo geral. Continua a monitorizar!`;
        }
        else {
            // Conversação geral inteligente
            responseText = `Olá Breno! Como assistente de IA focado na tua diabetes, analisei a tua leitura mais recente que foi de **${lastVal} mg/dL** (${status.label}).\n\nPara perguntas gerais sobre hábitos saudáveis, alimentação ou desporto, estou sempre disponível. \n\n*Nota: Em caso de sintomas graves, contacta sempre o Dr. Carlos Antunes ou liga para o 112/SNS24.*`;
        }

        // Adicionar resposta da IA com formatação rica
        appendChatMessage(responseText, "system");

    }, 1500);
}

// 13. EXPORTAR DADOS DE SIMULAÇÃO (EXTRA PREMIUM)
function exportSimulatedData() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Data/Hora,Glucose(mg/dL),Origem,Estado\r\n";
    
    measurements.forEach(m => {
        csvContent += `${m.id},${m.timestamp},${m.glucose},${m.source},${m.status}\r\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "historico_glicemia_glucoconnect.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    addAdminLog("Histórico de medições exportado para ficheiro CSV com sucesso.", "text-muted");
}
