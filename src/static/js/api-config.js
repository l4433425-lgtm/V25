// ARQV30 Enhanced v3.0 - API Configuration System
console.log('⚙️ Sistema de Configuração de APIs carregado');

class APIConfigManager {
    constructor() {
        this.apis = {
            'gemini': {
                name: 'Google Gemini 2.5 Pro',
                description: 'Modelo primário de IA para análises ultra-detalhadas',
                priority: 'critical',
                configured: true,
                tested: true
            },
            'openai': {
                name: 'OpenAI GPT-4',
                description: 'Modelo de fallback para análises complementares',
                priority: 'high',
                configured: false,
                tested: false
            },
            'groq': {
                name: 'Groq Llama',
                description: 'Modelo de alta velocidade para processamento rápido',
                priority: 'medium',
                configured: false,
                tested: false
            },
            'exa': {
                name: 'Exa Neural Search',
                description: 'Busca neural semântica avançada',
                priority: 'high',
                configured: false,
                tested: false
            },
            'jina': {
                name: 'Jina Reader',
                description: 'Extração avançada de conteúdo web',
                priority: 'high',
                configured: false,
                tested: false
            },
            'youtube': {
                name: 'YouTube Data API',
                description: 'Análise de vídeos e tendências',
                priority: 'medium',
                configured: false,
                tested: false
            }
        };

        this.init();
    }

    init() {
        console.log('🔧 Inicializando gerenciador de configuração de APIs');
        this.loadApiStatus();
        this.updateApiStatusDisplay();
        console.log('✅ Gerenciador de APIs inicializado');
    }

    // Método para compatibilidade
    async loadCurrentStatus() {
        await this.loadApiStatus();
        return this.getConfigurationStatus();
    }

    // Método para obter status de configuração
    getConfigurationStatus() {
        const configured = Object.values(this.apis).filter(api => api.configured).length;
        const total = Object.keys(this.apis).length;
        const critical_configured = Object.values(this.apis).filter(api => api.configured && api.priority === 'critical').length;

        return {
            configured_count: configured,
            total_count: total,
            critical_configured: critical_configured,
            health_percentage: Math.round((configured / total) * 100)
        };
    }

    async loadApiStatus() {
        try {
            const response = await fetch('/api/get_api_config');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();

            if (data.success && data.config) {
                Object.keys(this.apis).forEach(apiKey => {
                    if (data.config.hasOwnProperty(apiKey)) {
                        this.apis[apiKey].configured = data.config[apiKey] || false;
                        this.apis[apiKey].tested = data.config[apiKey] || false;
                    }
                });
            }

        } catch (error) {
            console.error('Erro ao carregar status das APIs:', error);
            // Set default configured status for development
            Object.keys(this.apis).forEach(apiKey => {
                this.apis[apiKey].configured = false;
                this.apis[apiKey].tested = false;
            });
        }
    }

    updateApiStatusDisplay() {
        // Update main page API status
        this.updateMainPageStatus();

        // Update modal if open
        if (document.getElementById('apiConfigModal').style.display !== 'none') {
            this.updateModalStatus();
        }
    }

    updateMainPageStatus() {
        const statusCard = document.getElementById('apiStatusCard');
        if (!statusCard) return;

        const statusGrid = document.getElementById('apiStatusGrid');
        if (!statusGrid) return;

        let configuredCount = 0;
        let totalCount = Object.keys(this.apis).length;
        let statusHTML = '';

        Object.entries(this.apis).forEach(([key, api]) => {
            if (api.configured) configuredCount++;

            const statusClass = api.configured ? 'configured' : 'missing';
            const iconClass = api.configured ? 'fa-check-circle' : 'fa-exclamation-circle';
            const priorityClass = `priority-${api.priority}`;

            statusHTML += `
                <div class="api-status-item ${statusClass} ${priorityClass}">
                    <div class="api-status-icon">
                        <i class="fas ${iconClass}"></i>
                    </div>
                    <div class="api-status-info">
                        <div class="api-name">${api.name}</div>
                        <div class="api-status-text">${api.configured ? 'Configurada' : 'Pendente'}</div>
                    </div>
                </div>
            `;
        });

        statusGrid.innerHTML = statusHTML;

        // Update overview stats
        const healthPercentage = Math.round((configuredCount / totalCount) * 100);
        statusCard.className = `api-status-card ${healthPercentage >= 50 ? 'healthy' : 'warning'}`;
    }

    updateModalStatus() {
        // Update modal overview
        const configuredCount = Object.values(this.apis).filter(api => api.configured).length;
        const missingCount = Object.keys(this.apis).length - configuredCount;
        const healthScore = Math.round((configuredCount / Object.keys(this.apis).length) * 100);

        const configuredCountEl = document.getElementById('configuredCount');
        const missingCountEl = document.getElementById('missingCount');
        const healthScoreEl = document.getElementById('healthScore');

        if (configuredCountEl) configuredCountEl.textContent = configuredCount;
        if (missingCountEl) missingCountEl.textContent = missingCount;
        if (healthScoreEl) healthScoreEl.textContent = `${healthScore}%`;

        // Update individual API status in modal
        Object.entries(this.apis).forEach(([key, api]) => {
            const statusEl = document.getElementById(`${key}-status`);
            if (statusEl) {
                statusEl.textContent = api.configured ? 'Configurada' : 'Não Configurado';
                statusEl.className = `api-status ${api.configured ? 'configured' : 'missing'}`;
            }
        });
    }

    async testAndSaveApi(apiKey) {
        const keyInput = document.getElementById(`${apiKey}-key`);
        if (!keyInput) {
            showAlert('Campo de chave não encontrado', 'error');
            return;
        }

        const apiKey_value = keyInput.value.trim();
        if (!apiKey_value) {
            showAlert('Por favor, insira a chave da API', 'warning');
            keyInput.focus();
            return;
        }

        const testBtn = keyInput.parentNode.querySelector('.api-test-btn');
        if (testBtn) {
            testBtn.disabled = true;
            testBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Testando...';
        }

        try {
            const response = await fetch('/api/test_api_key', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    api_provider: apiKey,
                    api_key: apiKey_value
                })
            });

            const result = await response.json();

            if (result.success) {
                // Save the API key
                await this.saveApiKey(apiKey, apiKey_value);

                this.apis[apiKey].configured = true;
                this.apis[apiKey].tested = true;

                showAlert(`✅ ${this.apis[apiKey].name} configurada com sucesso!`, 'success');
                keyInput.value = ''; // Clear for security
                this.updateApiStatusDisplay();
            } else {
                throw new Error(result.error || 'Teste da API falhou');
            }

        } catch (error) {
            console.error(`❌ Erro ao testar ${apiKey}:`, error);
            showAlert(`❌ Erro ao testar ${this.apis[apiKey].name}: ${error.message}`, 'error');
        } finally {
            if (testBtn) {
                testBtn.disabled = false;
                testBtn.innerHTML = '<i class="fas fa-check"></i> Testar';
            }
        }
    }

    async saveApiKey(apiKey, apiKeyValue) {
        try {
            const response = await fetch('/api/save_api_config', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    api_provider: apiKey,
                    api_key: apiKeyValue
                })
            });

            const result = await response.json();

            if (!result.success) {
                throw new Error(result.error || 'Falha ao salvar configuração');
            }

        } catch (error) {
            console.error('❌ Erro ao salvar API:', error);
            throw error;
        }
    }

    async testAllApis() {
        const testBtn = document.querySelector('[onclick="testAllApis()"]');
        if (testBtn) {
            testBtn.disabled = true;
            testBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Testando Todas...';
        }

        let tested = 0;
        let successful = 0;

        for (const [apiKey, api] of Object.entries(this.apis)) {
            const keyInput = document.getElementById(`${apiKey}-key`);
            if (keyInput && keyInput.value.trim()) {
                tested++;
                try {
                    await this.testAndSaveApi(apiKey);
                    successful++;
                } catch (error) {
                    console.error(`Erro ao testar ${apiKey}:`, error);
                }
            }
        }

        if (testBtn) {
            testBtn.disabled = false;
            testBtn.innerHTML = '<i class="fas fa-flask"></i> Testar Todas';
        }

        if (tested === 0) {
            showAlert('Nenhuma chave de API inserida para testar', 'warning');
        } else {
            showAlert(`Teste concluído: ${successful}/${tested} APIs configuradas com sucesso`, 
                     successful === tested ? 'success' : 'warning');
        }
    }

    async saveAllApiConfig() {
        const saveBtn = document.querySelector('[onclick="saveAllApiConfig()"]');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
        }

        try {
            let savedCount = 0;

            for (const [apiKey, api] of Object.entries(this.apis)) {
                const keyInput = document.getElementById(`${apiKey}-key`);
                if (keyInput && keyInput.value.trim()) {
                    try {
                        await this.saveApiKey(apiKey, keyInput.value.trim());
                        this.apis[apiKey].configured = true;
                        savedCount++;
                    } catch (error) {
                        console.error(`Erro ao salvar ${apiKey}:`, error);
                    }
                }
            }

            this.updateApiStatusDisplay();

            if (savedCount > 0) {
                showAlert(`✅ ${savedCount} configurações salvas com sucesso!`, 'success');
            } else {
                showAlert('Nenhuma configuração para salvar', 'info');
            }

        } catch (error) {
            console.error('❌ Erro ao salvar configurações:', error);
            showAlert('Erro ao salvar configurações', 'error');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = '<i class="fas fa-save"></i> Salvar Configurações';
            }
        }
    }
}

// Global API configuration functions
window.openApiConfig = function() {
    const modal = document.getElementById('apiConfigModal');
    if (modal) {
        modal.style.display = 'flex';
        window.apiConfigManager.updateModalStatus();
    }
};

window.closeApiConfig = function() {
    const modal = document.getElementById('apiConfigModal');
    if (modal) {
        modal.style.display = 'none';
    }
};

window.testAndSaveApi = function(apiKey) {
    if (window.apiConfigManager) {
        window.apiConfigManager.testAndSaveApi(apiKey);
    }
};

window.testAllApis = function() {
    if (window.apiConfigManager) {
        window.apiConfigManager.testAllApis();
    }
};

window.saveAllApiConfig = function() {
    if (window.apiConfigManager) {
        window.apiConfigManager.saveAllApiConfig();
    }
};

window.showApiGuide = function() {
    showAlert('Guia de configuração em desenvolvimento', 'info');
};

window.showApiPricing = function() {
    showAlert('Informações de preços em desenvolvimento', 'info');
};

window.showTroubleshooting = function() {
    showAlert('Solução de problemas em desenvolvimento', 'info');
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎯 Inicializando API Config Manager');
    window.apiConfigManager = new APIConfigManager();
});

// Close modal when clicking outside
document.addEventListener('click', function(e) {
    const modal = document.getElementById('apiConfigModal');
    if (modal && e.target === modal) {
        closeApiConfig();
    }
});

// Close modal with ESC key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeApiConfig();
    }
});