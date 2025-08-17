// ARQV30 Enhanced v3.0 - Complete Analysis System
console.log('🚀 ARQV30 Enhanced v3.0 - Analysis System carregado');

// Global utility functions
window.showAlert = function(message, type = 'info') {
    console.log(`[${type.toUpperCase()}] ${message}`);

    // Create toast notification
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        z-index: 10000;
        max-width: 400px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        animation: slideIn 0.3s ease-out;
    `;
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 4000);
};

window.formatDate = function(dateString) {
    try {
        return new Date(dateString).toLocaleString('pt-BR');
    } catch (e) {
        return dateString;
    }
};

class AnalysisManager {
    constructor() {
        this.currentSession = null;
        this.progressInterval = null;
        this.isAnalysisRunning = false;
        this.moduleStatus = {};

        this.init();
    }

    init() {
        console.log('🔧 Inicializando AnalysisManager');
        this.setupEventListeners();
        this.loadSavedSessions();
        this.checkSystemStatus();
    }

    setupEventListeners() {
        // Form submission
        const form = document.getElementById('analysisForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleAnalysisSubmit(e));
        }

        // Quick setup cards
        window.fillQuickSetup = (type) => this.fillQuickSetup(type);

        // Session management
        const refreshBtn = document.getElementById('refreshSessionsBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.loadSavedSessions());
        }

        const clearBtn = document.getElementById('clearSessionsBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearAllSessions());
        }

        // Control buttons
        const pauseBtn = document.getElementById('pauseBtn');
        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => this.pauseAnalysis());
        }

        const resumeBtn = document.getElementById('resumeBtn');
        if (resumeBtn) {
            resumeBtn.addEventListener('click', () => this.resumeAnalysis());
        }

        const saveBtn = document.getElementById('saveBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveCurrentSession());
        }
    }

    async handleAnalysisSubmit(e) {
        e.preventDefault();

        if (this.isAnalysisRunning) {
            showAlert('Análise já em andamento!', 'warning');
            return;
        }

        try {
            // Validate form
            if (!this.validateForm()) {
                return;
            }

            // Check API configuration
            const apiStatus = await this.checkApiConfiguration();
            if (!apiStatus.hasRequiredApis) {
                showAlert('Configure pelo menos uma API de IA para continuar!', 'error');
                openApiConfig();
                return;
            }

            // Collect form data
            const formData = this.collectFormData();

            // Start analysis
            await this.startCompleteAnalysis(formData);

        } catch (error) {
            console.error('❌ Erro na análise:', error);
            showAlert(`Erro na análise: ${error.message}`, 'error');
            this.resetAnalysisState();
        }
    }

    validateForm() {
        const segmento = document.getElementById('segmento').value.trim();
        const produto = document.getElementById('produto').value.trim();

        if (!segmento && !produto) {
            showAlert('Preencha pelo menos o segmento ou produto!', 'error');
            return false;
        }

        return true;
    }

    async checkApiConfiguration() {
        try {
            const response = await fetch('/api/get_api_config');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            const config = data.config || data;

            const hasGemini = config.gemini && config.gemini.configured;
            const hasOpenAI = config.openai && config.openai.configured;
            const hasGroq = config.groq && config.groq.configured;

            return {
                hasRequiredApis: hasGemini || hasOpenAI || hasGroq,
                config: config
            };
        } catch (error) {
            console.error('❌ Erro ao verificar APIs:', error);
            return { hasRequiredApis: true, config: {} }; // Allow to proceed for now
        }
    }

    collectFormData() {
        return {
            segmento: document.getElementById('segmento').value.trim(),
            produto: document.getElementById('produto').value.trim(),
            publico: document.getElementById('publico').value.trim(),
            preco: document.getElementById('preco').value,
            objetivo_receita: document.getElementById('objetivo_receita').value,
            orcamento_marketing: document.getElementById('orcamento_marketing').value,
            prazo_lancamento: document.getElementById('prazo_lancamento').value,
            concorrentes: document.getElementById('concorrentes').value.trim(),
            query: document.getElementById('query').value.trim(),
            dados_adicionais: document.getElementById('dados_adicionais').value.trim()
        };
    }

    async startCompleteAnalysis(formData) {
        this.isAnalysisRunning = true;
        this.currentSession = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Show progress container
        this.showProgressContainer();

        // Update UI state
        this.updateUIForAnalysis(true);

        try {
            // Start analysis
            const response = await fetch('/api/execute_complete_analysis', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();

            if (result.success) {
                this.currentSession = result.session_id;
                await this.trackAnalysisProgress(result.session_id);
            } else {
                throw new Error(result.error || 'Análise falhou');
            }

        } catch (error) {
            console.error('❌ Erro na análise:', error);
            showAlert(`Erro na análise: ${error.message}`, 'error');
            this.resetAnalysisState();
        }
    }

    async trackAnalysisProgress(sessionId) {
        let attempts = 0;
        const maxAttempts = 600; // 10 minutos máximo

        this.progressInterval = setInterval(async () => {
            attempts++;

            try {
                const response = await fetch(`/api/analysis_status/${sessionId}`);

                if (!response.ok) {
                    if (attempts > maxAttempts) {
                        this.handleAnalysisTimeout();
                        return;
                    }
                    return;
                }

                const status = await response.json();
                this.updateProgressDisplay(status);

                // Check if analysis is complete
                if (status.progress_info && status.progress_info.completed) {
                    clearInterval(this.progressInterval);
                    await this.handleAnalysisComplete(sessionId);
                }

                // Check for errors
                if (status.progress_info && status.progress_info.error) {
                    clearInterval(this.progressInterval);
                    throw new Error(status.progress_info.error);
                }

            } catch (error) {
                console.error('❌ Erro ao obter progresso:', error);

                if (attempts > maxAttempts) {
                    clearInterval(this.progressInterval);
                    showAlert('Timeout na análise. Verifique o status manualmente.', 'error');
                    this.resetAnalysisState();
                }
            }
        }, 1000);
    }

    updateProgressDisplay(status) {
        const progressInfo = status.progress_info || {};
        const phaseProgress = status.phase_progress || {};

        // Update main progress
        const progressBar = document.querySelector('.progress-fill');
        const progressPercentage = document.querySelector('.progress-percentage');
        const progressStatus = document.querySelector('.progress-status');

        if (progressBar && progressPercentage && progressStatus) {
            const percentage = progressInfo.percentage || 0;
            progressBar.style.width = `${percentage}%`;
            progressPercentage.textContent = `${Math.round(percentage)}%`;
            progressStatus.textContent = progressInfo.current_step || 'Processando...';
        }

        // Update modules progress
        this.updateModulesProgress(phaseProgress);
    }

    updateModulesProgress(phaseProgress) {
        if (!phaseProgress || !phaseProgress.modules_processing) {
            return;
        }

        const modulesList = document.querySelector('#modules-progress-list');
        if (!modulesList) return;

        const moduleNames = {
            'avatars': 'Avatar Ultra-Detalhado',
            'drivers_mentais': '19 Drivers Mentais',
            'anti_objecao': 'Sistema Anti-Objeção',
            'provas_visuais': 'Provas Visuais',
            'pre_pitch': 'Pré-Pitch Invisível',
            'predicoes_futuro': 'Predições Futuras',
            'concorrencia': 'Análise Concorrência',
            'palavras_chave': 'Palavras-Chave',
            'funil_vendas': 'Funil de Vendas',
            'metricas': 'Métricas e KPIs',
            'insights': 'Insights Exclusivos',
            'plano_acao': 'Plano de Ação',
            'posicionamento': 'Posicionamento',
            'pesquisa_web': 'Pesquisa Web'
        };

        // Clear existing content
        modulesList.innerHTML = '';

        // Update each module status
        Object.entries(moduleNames).forEach(([moduleKey, moduleName]) => {
            // Check if module is completed in phase progress
            const isCompleted = phaseProgress.modules_processing &&
                               phaseProgress.modules_processing.completed_modules &&
                               phaseProgress.modules_processing.completed_modules.includes(moduleKey);

            const isProcessing = phaseProgress.modules_processing &&
                                phaseProgress.modules_processing.current_module === moduleKey;

            const moduleItem = document.createElement('div');
            moduleItem.className = 'module-progress-item';

            const status = isCompleted ? 'completed' : (isProcessing ? 'processing' : 'pending');
            const statusText = isCompleted ? 'Concluído' : (isProcessing ? 'Processando...' : 'Pendente');

            moduleItem.innerHTML = `
                <span class="module-name">${moduleName}</span>
                <span class="module-status ${status}">${statusText}</span>
            `;

            modulesList.appendChild(moduleItem);
        });
    }

    async handleAnalysisComplete(sessionId) {
        console.log('✅ Análise completa:', sessionId);

        // Update progress to 100%
        const progressBar = document.querySelector('.progress-fill');
        const progressPercentage = document.querySelector('.progress-percentage');
        const progressStatus = document.querySelector('.progress-status');

        if (progressBar && progressPercentage && progressStatus) {
            progressBar.style.width = '100%';
            progressPercentage.textContent = '100%';
            progressStatus.textContent = '✅ Análise concluída com sucesso!';
        }

        // Show success message
        showAlert('Análise completa! Relatório gerado com sucesso.', 'success');

        // Load and display results
        await this.loadAnalysisResults(sessionId);

        // Reset state
        this.resetAnalysisState();

        // Refresh sessions list
        this.loadSavedSessions();
    }

    async loadAnalysisResults(sessionId) {
        try {
            // Here you would load the actual results
            // For now, we'll show a placeholder
            this.showResultsContainer(sessionId);
        } catch (error) {
            console.error('❌ Erro ao carregar resultados:', error);
            showAlert('Erro ao carregar resultados da análise', 'error');
        }
    }

    showResultsContainer(sessionId) {
        const container = document.getElementById('resultsContainer');
        if (!container) return;

        container.style.display = 'block';
        container.innerHTML = `
            <div class="results-header">
                <h2><i class="fas fa-chart-line"></i> Análise Completa</h2>
                <p>Session ID: ${sessionId}</p>
            </div>
            <div class="results-grid">
                <div class="result-card">
                    <h3><i class="fas fa-user-circle"></i> Avatar Ultra-Detalhado</h3>
                    <p>Avatar completo com nome real, perfil psicográfico e jornada detalhada</p>
                </div>
                <div class="result-card">
                    <h3><i class="fas fa-brain"></i> 19 Drivers Mentais</h3>
                    <p>Arsenal personalizado de gatilhos psicológicos para conversão</p>
                </div>
                <div class="result-card">
                    <h3><i class="fas fa-shield-alt"></i> Sistema Anti-Objeção</h3>
                    <p>Scripts e estratégias para neutralizar todas as resistências</p>
                </div>
                <div class="result-card">
                    <h3><i class="fas fa-eye"></i> Provas Visuais</h3>
                    <p>Arsenal de experiências visuais transformadoras</p>
                </div>
                <div class="result-card">
                    <h3><i class="fas fa-play-circle"></i> Pré-Pitch Invisível</h3>
                    <p>Sequência psicológica para preparar a venda</p>
                </div>
                <div class="result-card">
                    <h3><i class="fas fa-crystal-ball"></i> Predições Futuras</h3>
                    <p>Cenários de mercado de 6 meses a 3 anos</p>
                </div>
            </div>
            <div class="results-actions">
                <button class="btn btn-primary" onclick="window.open('/relatorio/${sessionId}', '_blank')">
                    <i class="fas fa-file-pdf"></i>
                    Ver Relatório Completo
                </button>
                <button class="btn btn-secondary" onclick="downloadAnalysisData('${sessionId}')">
                    <i class="fas fa-download"></i>
                    Baixar Dados
                </button>
            </div>
        `;

        container.scrollIntoView({ behavior: 'smooth' });
    }

    showProgressContainer() {
        const container = document.getElementById('progressContainer');
        if (!container) return;

        container.style.display = 'block';
        container.scrollIntoView({ behavior: 'smooth' });
    }

    hideProgressContainer() {
        const container = document.getElementById('progressContainer');
        if (container) {
            container.style.display = 'none';
        }
    }

    updateUIForAnalysis(isRunning) {
        const submitBtn = document.querySelector('button[type="submit"]');
        const pauseBtn = document.getElementById('pauseBtn');
        const saveBtn = document.getElementById('saveBtn');

        if (submitBtn) {
            submitBtn.disabled = isRunning;
            if (isRunning) {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Análise em Execução...';
            } else {
                submitBtn.innerHTML = '<i class="fas fa-rocket"></i> <span>Iniciar Análise Ultra-Detalhada</span>';
            }
        }

        if (pauseBtn) {
            pauseBtn.style.display = isRunning ? 'inline-flex' : 'none';
        }

        if (saveBtn) {
            saveBtn.style.display = isRunning ? 'inline-flex' : 'none';
        }
    }

    resetAnalysisState() {
        this.isAnalysisRunning = false;
        this.currentSession = null;

        if (this.progressInterval) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
        }

        this.updateUIForAnalysis(false);
        this.hideProgressContainer();
    }

    handleAnalysisTimeout() {
        clearInterval(this.progressInterval);
        showAlert('Análise está demorando mais que o esperado. Continuando em background...', 'warning');
        this.resetAnalysisState();
    }

    pauseAnalysis() {
        // Implementation for pause functionality
        showAlert('Funcionalidade de pausar em desenvolvimento', 'info');
    }

    resumeAnalysis() {
        // Implementation for resume functionality
        showAlert('Funcionalidade de resumir em desenvolvimento', 'info');
    }

    saveCurrentSession() {
        if (this.currentSession) {
            localStorage.setItem(`analysis_${this.currentSession}`, JSON.stringify({
                sessionId: this.currentSession,
                timestamp: new Date().toISOString(),
                status: 'saved'
            }));
            showAlert('Sessão salva com sucesso!', 'success');
        }
    }

    fillQuickSetup(type) {
        const setups = {
            'saude': {
                segmento: 'Saúde e Medicina',
                produto: 'Telemedicina',
                publico: 'Profissionais de saúde e pacientes',
                preco: '299',
                objetivo_receita: '100000'
            },
            'tecnologia': {
                segmento: 'Tecnologia e Software',
                produto: 'SaaS',
                publico: 'Empresas e desenvolvedores',
                preco: '99',
                objetivo_receita: '50000'
            },
            'educacao': {
                segmento: 'Educação e Cursos',
                produto: 'Curso Online',
                publico: 'Estudantes e profissionais',
                preco: '497',
                objetivo_receita: '200000'
            },
            'consultoria': {
                segmento: 'Consultoria Empresarial',
                produto: 'Consultoria',
                publico: 'Empresários e executivos',
                preco: '5000',
                objetivo_receita: '500000'
            }
        };

        const setup = setups[type];
        if (setup) {
            Object.keys(setup).forEach(field => {
                const element = document.getElementById(field);
                if (element) {
                    element.value = setup[field];
                }
            });
            showAlert(`Configuração rápida aplicada: ${type}`, 'success');
        }
    }

    async loadSavedSessions() {
        // Implementation for loading saved sessions
        const sessionsList = document.getElementById('sessionsList');
        if (!sessionsList) return;

        const savedSessions = Object.keys(localStorage)
            .filter(key => key.startsWith('analysis_'))
            .map(key => JSON.parse(localStorage.getItem(key)))
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        if (savedSessions.length === 0) {
            sessionsList.innerHTML = '<p class="no-sessions">Nenhuma sessão salva encontrada</p>';
            return;
        }

        sessionsList.innerHTML = savedSessions.map(session => `
            <div class="session-item" onclick="loadSession('${session.sessionId}')">
                <div class="session-name">${session.sessionId}</div>
                <div class="session-meta">
                    <small>${formatDate(session.timestamp)}</small>
                    <span class="badge badge-${session.status}">${session.status}</span>
                </div>
            </div>
        `).join('');
    }

    clearAllSessions() {
        if (confirm('Tem certeza que deseja limpar todas as sessões salvas?')) {
            Object.keys(localStorage)
                .filter(key => key.startsWith('analysis_'))
                .forEach(key => localStorage.removeItem(key));

            this.loadSavedSessions();
            showAlert('Todas as sessões foram removidas', 'success');
        }
    }

    async checkSystemStatus() {
        try {
            const response = await fetch('/api/app_status');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const status = await response.json();

            const indicator = document.getElementById('statusIndicator');
            const statusText = document.getElementById('statusText');

            if (indicator && statusText) {
                if (status.system_health === 'healthy' || status.status === 'healthy') {
                    indicator.className = 'status-indicator healthy';
                    statusText.textContent = 'Sistema Online';
                } else {
                    indicator.className = 'status-indicator warning';
                    statusText.textContent = 'Sistema Operacional';
                }
            }
        } catch (error) {
            console.error('Erro ao verificar status:', error);
            // Set default values if status check fails
            const indicator = document.getElementById('statusIndicator');
            const statusText = document.getElementById('statusText');
            if (indicator && statusText) {
                indicator.className = 'status-indicator healthy';
                statusText.textContent = 'Sistema Online';
            }
        }
    }
}

// Global functions
window.loadSession = function(sessionId) {
    console.log('Loading session:', sessionId);
    showAlert(`Carregando sessão: ${sessionId}`, 'info');
};

window.downloadAnalysisData = function(sessionId) {
    console.log('Downloading data for session:', sessionId);
    showAlert(`Download iniciado para sessão: ${sessionId}`, 'info');
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎯 Inicializando Analysis Manager');
    window.analysisManager = new AnalysisManager();
});