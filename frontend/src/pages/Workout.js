import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, RefreshCw, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import FeedbackButton from "../components/FeedbackButton";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Workout = () => {
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchPlan();
  }, []);

  const fetchPlan = async () => {
    try {
      const res = await fetch(`${API}/workout`, { credentials: "include" });
      const data = await res.json();
      if (data.plan) {
        setPlan(data);
      }
    } catch (error) {
      console.error("Erro ao buscar plano:", error);
    } finally {
      setLoading(false);
    }
  };

  const generatePlan = async () => {
    setGenerating(true);
    try {
      const res = await fetch(`${API}/ai/generate-workout`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Erro ao gerar plano");
      const data = await res.json();
      toast.success("Plano de treino gerado com sucesso! 💪");
      fetchPlan();
    } catch (error) {
      toast.error("Erro ao gerar plano de treino");
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  const downloadPlan = () => {
    if (!plan) return;
    const content = plan.plan.content || JSON.stringify(plan.plan);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plano-treino-essencia-fit.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Download iniciado! 💾");
  };

  return (
    <div className="min-h-screen bg-brand-obsidian dark-theme">
      <header className="bg-brand-obsidian-card border-b border-brand-obsidian-border">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-gray-300 hover:text-white transition-all mb-4"
            data-testid="back-button"
          >
            <ArrowLeft className="w-5 h-5" />
            Voltar
          </button>
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white font-heading">Meu Treino</h1>
              <p className="text-gray-400 mt-1">Plano personalizado com técnicas de performance</p>
            </div>
            <div className="flex gap-2">
              {plan && (
                <button
                  onClick={downloadPlan}
                  className="flex items-center gap-2 px-4 py-2 rounded-full border border-brand-obsidian-border hover:border-brand-orange text-gray-300 hover:text-brand-orange transition-all"
                  data-testid="download-workout-button"
                >
                  <Download className="w-4 h-4" />
                  Baixar
                </button>
              )}
              <button
                onClick={generatePlan}
                disabled={generating}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white transition-all disabled:opacity-50"
                data-testid="regenerate-workout-button"
              >
                {generating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {plan ? "Gerar Novo" : "Gerar Plano"}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
          </div>
        ) : plan ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-8"
            data-testid="workout-plan-card"
          >
            <div className="mb-6">
              <span className="inline-block px-4 py-2 bg-brand-orange/20 text-brand-orange rounded-full text-sm font-medium">
                🎯 Periodização: {plan.periodization}
              </span>
            </div>
            <div className="prose prose-invert max-w-none">
              <div className="text-gray-200 leading-relaxed space-y-4 font-mono text-sm">
                {plan.plan.content.split('\n').map((line, idx) => {
                  // Destaque para títulos principais
                  if (line.includes('═══') || line.startsWith('🎯') || line.startsWith('💪') || line.startsWith('⚡') || line.startsWith('📈') || line.startsWith('⚠️')) {
                    return <div key={idx} className="text-brand-orange font-bold text-base my-2">{line}</div>;
                  }
                  // Destaque para separadores
                  if (line.includes('━━━')) {
                    return <div key={idx} className="text-gray-600 my-3">{line}</div>;
                  }
                  // Destaque para itens com bullet
                  if (line.trim().startsWith('•')) {
                    return <div key={idx} className="text-green-400 ml-4">{line}</div>;
                  }
                  // Destaque para números de exercícios
                  if (/^\d+\./.test(line.trim())) {
                    return <div key={idx} className="text-yellow-400 font-semibold mt-4">{line}</div>;
                  }
                  // Linha normal
                  return <div key={idx} className={line.trim() === '' ? 'h-2' : ''}>{line}</div>;
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-12">
              <div className="text-6xl mb-4">🏋️</div>
              <p className="text-gray-400 text-lg mb-6">Nenhum plano de treino gerado ainda</p>
              <p className="text-gray-500 mb-8">Gere seu plano personalizado com técnicas de performance</p>
              <button
                onClick={generatePlan}
                disabled={generating}
                className="bg-brand-orange hover:bg-brand-orange-hover text-white px-8 py-4 rounded-full font-bold text-lg transition-all disabled:opacity-50 inline-flex items-center gap-2"
                data-testid="generate-first-workout-button"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Gerando seu plano...
                  </>
                ) : (
                  "🚀 Gerar Meu Plano de Treino"
                )}
              </button>
            </div>
          </motion.div>
        )}
      </main>

      <FeedbackButton page="Treino" />
    </div>
  );
};

export default Workout;