
#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ARQV30 Enhanced v3.0 - Master Analysis Orchestrator
Orquestrador mestre que implementa a nova metodologia aprimorada
"""

import os
import logging
import time
from datetime import datetime
from typing import Dict, List, Any, Optional, Callable
from services.massive_data_collector import massive_data_collector
from services.enhanced_module_processor import enhanced_module_processor
from services.comprehensive_report_generator_v3 import comprehensive_report_generator_v3
from services.auto_save_manager import salvar_etapa, salvar_erro

logger = logging.getLogger(__name__)

class MasterAnalysisOrchestrator:
    """Orquestrador mestre para nova metodologia aprimorada"""

    def __init__(self):
        """Inicializa o orquestrador mestre"""
        self.execution_phases = [
            "massive_data_collection",
            "json_giant_creation", 
            "modules_processing",
            "detailed_report_generation"
        ]
        
        self.current_phase = None
        self.phase_progress = {}
        self.session_data = {}
        
        logger.info("🎯 Master Analysis Orchestrator v3.0 inicializado")

    def execute_complete_analysis(
        self,
        query: str,
        context: Dict[str, Any],
        session_id: str,
        progress_callback: Optional[Callable] = None
    ) -> Dict[str, Any]:
        """Executa análise completa com TODAS as fases garantidas"""
        
        logger.info(f"🚀 INICIANDO ANÁLISE COMPLETA APRIMORADA: {session_id}")
        
        analysis_start_time = time.time()
        
        execution_results = {
            "success": False,
            "session_id": session_id,
            "execution_started": datetime.now().isoformat(),
            "phases_completed": [],
            "phases_failed": [],
            "massive_data_summary": {},
            "modules_summary": {},
            "detailed_report_summary": {},
            "execution_time": 0,
            "methodology": "ARQV30_Enhanced_v3.0_APRIMORADA"
        }

        try:
            # FASE 1: Coleta massiva de dados
            if progress_callback:
                progress_callback("phase_1", "📊 FASE 1: Coletando dados massivos...")
            
            massive_data = self._execute_phase_1_data_collection(
                query, context, session_id, progress_callback
            )
            
            execution_results["phases_completed"].append("massive_data_collection")
            execution_results["massive_data_summary"] = self._summarize_massive_data(massive_data)
            
            # FASE 2: Criação do JSON gigante
            if progress_callback:
                progress_callback("phase_2", "🔧 FASE 2: Consolidando dados em JSON gigante...")
            
            json_giant = self._execute_phase_2_json_creation(
                massive_data, context, session_id, progress_callback
            )
            
            execution_results["phases_completed"].append("json_giant_creation")
            
            # FASE 3: Processamento de módulos
            if progress_callback:
                progress_callback("phase_3", "⚙️ FASE 3: Processando TODOS os 14 módulos...")
            
            modules_results = self._execute_phase_3_modules_processing(
                massive_data, context, session_id, progress_callback
            )
            
            execution_results["phases_completed"].append("modules_processing")
            execution_results["modules_summary"] = self._summarize_modules_results(modules_results)
            
            # FASE 4: Geração do relatório detalhado
            if progress_callback:
                progress_callback("phase_4", "📖 FASE 4: Gerando relatório detalhado...")
            
            detailed_report = self._execute_phase_4_report_generation(
                massive_data, modules_results, context, session_id, progress_callback
            )
            
            execution_results["phases_completed"].append("detailed_report_generation")
            execution_results["detailed_report_summary"] = self._summarize_report(detailed_report)
            
            # Finalização
            execution_results["success"] = True
            execution_results["execution_completed"] = datetime.now().isoformat()
            execution_results["execution_time"] = time.time() - analysis_start_time
            
            # Salva resultado final
            salvar_etapa("analysis_execution_complete", execution_results, categoria="completas")
            
            if progress_callback:
                progress_callback("completed", "✅ Análise completa concluída com sucesso!")
            
            logger.info(f"✅ ANÁLISE COMPLETA CONCLUÍDA: {session_id} em {execution_results['execution_time']:.2f}s")
            
            return execution_results

        except Exception as e:
            logger.error(f"❌ ERRO CRÍTICO na análise {session_id}: {e}")
            
            execution_results["success"] = False
            execution_results["error"] = str(e)
            execution_results["failed_phase"] = self.current_phase
            execution_results["execution_time"] = time.time() - analysis_start_time
            
            salvar_erro("analysis_execution_failed", e, contexto={
                "session_id": session_id,
                "failed_phase": self.current_phase,
                "phases_completed": execution_results["phases_completed"]
            })
            
            if progress_callback:
                progress_callback("error", f"❌ Erro na análise: {str(e)}")
            
            return execution_results

    def _execute_phase_1_data_collection(
        self, 
        query: str, 
        context: Dict[str, Any], 
        session_id: str,
        progress_callback: Optional[Callable] = None
    ) -> Dict[str, Any]:
        """Executa FASE 1: Coleta massiva de dados"""
        
        self.current_phase = "massive_data_collection"
        logger.info("📊 EXECUTANDO FASE 1: COLETA MASSIVA DE DADOS")
        
        try:
            if progress_callback:
                progress_callback("phase_1.start", "🌐 Iniciando coleta massiva de dados...")
            
            # Executa coleta massiva
            massive_data = massive_data_collector.collect_massive_data_complete(
                query=query,
                context=context,
                session_id=session_id,
                progress_callback=lambda step, msg: progress_callback(f"phase_1.{step}", msg) if progress_callback else None
            )
            
            if progress_callback:
                progress_callback("phase_1.complete", "✅ Coleta massiva concluída")
            
            # Valida dados coletados
            if not massive_data or massive_data.get("statistics", {}).get("total_sources", 0) == 0:
                logger.warning("⚠️ Poucos dados coletados, continuando com dados disponíveis")
            
            return massive_data
            
        except Exception as e:
            logger.error(f"❌ FASE 1 FALHOU: {e}")
            raise e

    def _execute_phase_2_json_creation(
        self, 
        massive_data: Dict[str, Any], 
        context: Dict[str, Any], 
        session_id: str,
        progress_callback: Optional[Callable] = None
    ) -> Dict[str, Any]:
        """Executa FASE 2: Criação do JSON gigante consolidado"""
        
        self.current_phase = "json_giant_creation"
        logger.info("🔧 EXECUTANDO FASE 2: CRIAÇÃO DO JSON GIGANTE")
        
        try:
            if progress_callback:
                progress_callback("phase_2.consolidation", "📋 Consolidando dados em JSON estruturado...")
            
            # Cria JSON gigante consolidado
            json_giant = {
                "session_id": session_id,
                "creation_timestamp": datetime.now().isoformat(),
                "methodology": "ARQV30_Enhanced_v3.0",
                "context": context,
                "massive_data": massive_data,
                "statistics": massive_data.get("statistics", {}),
                "quality_metrics": {
                    "total_sources": massive_data.get("statistics", {}).get("total_sources", 0),
                    "content_length": massive_data.get("statistics", {}).get("total_content_length", 0),
                    "collection_time": massive_data.get("statistics", {}).get("collection_time", 0),
                    "data_quality": "PREMIUM" if massive_data.get("statistics", {}).get("total_sources", 0) > 10 else "STANDARD"
                }
            }
            
            # Salva JSON gigante
            salvar_etapa("json_giant_consolidated", json_giant, categoria="completas")
            
            if progress_callback:
                progress_callback("phase_2.complete", "✅ JSON gigante criado e salvo")
            
            logger.info(f"✅ JSON gigante criado: {json_giant['quality_metrics']['total_sources']} fontes consolidadas")
            
            return json_giant
            
        except Exception as e:
            logger.error(f"❌ FASE 2 FALHOU: {e}")
            raise e

    def _execute_phase_3_modules_processing(
        self, 
        massive_data: Dict[str, Any], 
        context: Dict[str, Any], 
        session_id: str,
        progress_callback: Optional[Callable] = None
    ) -> Dict[str, Any]:
        """Executa FASE 3: Processamento de TODOS os 14 módulos"""
        
        self.current_phase = "modules_processing"
        logger.info("⚙️ EXECUTANDO FASE 3: PROCESSAMENTO DE TODOS OS MÓDULOS")
        
        try:
            if progress_callback:
                progress_callback("phase_3.start", "🔧 Iniciando processamento de 14 módulos...")
            
            # Processa TODOS os módulos com garantia de completude
            modules_results = enhanced_module_processor.process_all_modules_from_massive_data(
                massive_data=massive_data,
                context=context,
                session_id=session_id,
                progress_callback=lambda step, msg: progress_callback(f"phase_3.{step}", msg) if progress_callback else None
            )
            
            if progress_callback:
                progress_callback("phase_3.validation", "✅ Validando completude dos módulos...")
            
            # Valida que todos os módulos foram processados
            required_modules = [
                'avatars', 'drivers_mentais', 'anti_objecao', 'provas_visuais',
                'pre_pitch', 'predicoes_futuro', 'concorrencia', 'palavras_chave',
                'funil_vendas', 'metricas', 'insights', 'plano_acao',
                'posicionamento', 'pesquisa_web'
            ]
            
            processed_modules = list(modules_results.get("modules_data", {}).keys())
            missing_modules = [m for m in required_modules if m not in processed_modules]
            
            if missing_modules:
                logger.warning(f"⚠️ Módulos faltando: {missing_modules}")
                # Cria módulos de emergência para os faltantes
                for module in missing_modules:
                    emergency_result = enhanced_module_processor._create_emergency_module_result(module, context)
                    modules_results["modules_data"][module] = emergency_result
            
            if progress_callback:
                progress_callback("phase_3.complete", f"✅ {len(processed_modules)} módulos processados")
            
            logger.info(f"✅ FASE 3 concluída: {modules_results['processing_summary']['completeness_score']:.1f}% de completude")
            
            return modules_results
            
        except Exception as e:
            logger.error(f"❌ FASE 3 FALHOU: {e}")
            raise e

    def _execute_phase_4_report_generation(
        self, 
        massive_data: Dict[str, Any], 
        modules_results: Dict[str, Any],
        context: Dict[str, Any],
        session_id: str,
        progress_callback: Optional[Callable] = None
    ) -> Dict[str, Any]:
        """Executa FASE 4: Geração do relatório detalhado"""
        
        self.current_phase = "detailed_report_generation"
        logger.info("📊 EXECUTANDO FASE 4: GERAÇÃO DO RELATÓRIO DETALHADO")
        
        try:
            if progress_callback:
                progress_callback("phase_4.start", "📖 Gerando relatório detalhado...")
            
            # Gera relatório final detalhado
            detailed_report = comprehensive_report_generator_v3.generate_detailed_report(
                massive_data, 
                modules_results.get("modules_data", {}),
                context,
                session_id
            )
            
            if progress_callback:
                progress_callback("phase_4.validation", "✅ Validando relatório...")
            
            # Valida relatório gerado
            pages_estimated = detailed_report.get("estatisticas_relatorio", {}).get("paginas_estimadas", 0)
            sections_generated = detailed_report.get("estatisticas_relatorio", {}).get("secoes_geradas", 0)
            
            if pages_estimated < 20:
                logger.warning(f"⚠️ Relatório pode estar incompleto: {pages_estimated} páginas")
            
            if sections_generated < 15:
                logger.warning(f"⚠️ Poucas seções geradas: {sections_generated}")
            
            if progress_callback:
                progress_callback("phase_4.complete", f"✅ Relatório de {pages_estimated} páginas gerado")
            
            logger.info(f"✅ FASE 4 concluída: Relatório com {pages_estimated} páginas e {sections_generated} seções")
            
            return detailed_report
            
        except Exception as e:
            logger.error(f"❌ FASE 4 FALHOU: {e}")
            raise e

    def _summarize_massive_data(self, massive_data: Dict[str, Any]) -> Dict[str, Any]:
        """Cria sumário dos dados massivos"""
        stats = massive_data.get("statistics", {})
        
        return {
            "total_sources": stats.get("total_sources", 0),
            "total_content_length": stats.get("total_content_length", 0),
            "collection_time": stats.get("collection_time", 0),
            "sources_by_type": stats.get("sources_by_type", {}),
            "quality_level": "PREMIUM" if stats.get("total_sources", 0) > 10 else "STANDARD",
            "data_completeness": "100%" if stats.get("total_sources", 0) > 5 else "PARTIAL"
        }

    def _summarize_modules_results(self, modules_results: Dict[str, Any]) -> Dict[str, Any]:
        """Cria sumário dos resultados dos módulos"""
        summary = modules_results.get("processing_summary", {})
        
        return {
            "total_modules_processed": summary.get("total_modules_processed", 0),
            "successful_modules": summary.get("successful_modules", 0),
            "failed_modules": summary.get("failed_modules", 0),
            "completeness_score": summary.get("completeness_score", 0),
            "quality_level": "PREMIUM" if summary.get("completeness_score", 0) >= 90 else "HIGH",
            "all_modules_guaranteed": summary.get("total_modules_processed", 0) >= 14
        }

    def _summarize_report(self, detailed_report: Dict[str, Any]) -> Dict[str, Any]:
        """Cria sumário do relatório detalhado"""
        stats = detailed_report.get("estatisticas_relatorio", {})
        
        return {
            "paginas_estimadas": stats.get("paginas_estimadas", 0),
            "secoes_geradas": stats.get("secoes_geradas", 0),
            "taxa_completude": stats.get("taxa_completude", 0),
            "qualidade_relatorio": stats.get("qualidade_relatorio", "STANDARD"),
            "report_completeness": "COMPLETE" if stats.get("taxa_completude", 0) >= 90 else "PARTIAL"
        }

    def get_phase_progress(self, session_id: str) -> Dict[str, Any]:
        """Obtém progresso das fases para uma sessão"""
        return self.phase_progress.get(session_id, {})

    def reset_orchestrator(self):
        """Reseta o orquestrador"""
        self.current_phase = None
        self.phase_progress = {}
        self.session_data = {}
        logger.info("🔄 Master Orchestrator resetado")

# Instância global
master_analysis_orchestrator = MasterAnalysisOrchestrator()
