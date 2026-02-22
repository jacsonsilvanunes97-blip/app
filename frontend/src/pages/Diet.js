import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, RefreshCw, Loader2, Droplets } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import FeedbackButton from "../components/FeedbackButton";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Diet = () => {
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchPlan();
  }, []);

  const fetchPlan = async () => {
    try {
      const res = await fetch(`${API}/diet`, { credentials: "include" });
      const data = await res.json();
      if (data.diet) {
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
      const res = await fetch(`${API}/ai/generate-diet`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Erro ao gerar plano");
      const data = await res.json();
      toast.success("Plano alimentar gerado com sucesso! 🍽️");
      fetchPlan();
    } catch (error) {
      toast.error("Erro ao gerar plano alimentar");
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  const downloadPlan = () => {
    if (!plan) return;
    const content = plan.diet.content || JSON.stringify(plan.diet);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plano-dieta-essencia-fit.txt";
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
              <h1 className="text-3xl font-bold text-white font-heading">Minha Dieta</h1>
              <p className="text-gray-400 mt-1">Plano alimentar personalizado com macros detalhados</p>
            </div>
            <div className="flex gap-2">
              {plan && (
                <button
                  onClick={downloadPlan}
                  className="flex items-center gap-2 px-4 py-2 rounded-full border border-brand-obsidian-border hover:border-brand-orange text-gray-300 hover:text-brand-orange transition-all"
                  data-testid="download-diet-button"
                >
                  <Download className="w-4 h-4" />
                  Baixar
                </button>
              )}
              <button
                onClick={generatePlan}
                disabled={generating}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white transition-all disabled:opacity-50"
                data-testid="regenerate-diet-button"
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
          <>
            {/* Water Intake Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-2xl p-6 mb-6"
              data-testid="water-intake-card"
            >
              <div className="flex items-center gap-4">
                <div className="p-4 bg-blue-500/20 rounded-2xl">
                  <Droplets className="w-10 h-10 text-blue-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-bold text-xl mb-1">💧 Meta de Hidratação Diária</h3>
                  <p className="text-gray-300 text-lg">
                    Beba <span className="text-blue-400 font-bold text-2xl">{plan.water_intake}L</span> de água por dia para otimizar seus resultados
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Diet Plan Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-8"
              data-testid="diet-plan-card"
            >
              <div className="prose prose-invert max-w-none">
                <div className="text-gray-200 leading-relaxed space-y-4 font-mono text-sm">
                  {plan.diet.content.split('\n').map((line, idx) => {
                    // Destaque para títulos principais
                    if (line.includes('═══') || line.startsWith('🍽️') || line.startsWith('📈') || line.startsWith('🍳') || line.startsWith('💊') || line.startsWith('💧') || line.startsWith('⚠️')) {
                      return <div key={idx} className="text-brand-orange font-bold text-base my-2">{line}</div>;
                    }
                    // Destaque para separadores
                    if (line.includes('━━━')) {
                      return <div key={idx} className="text-gray-600 my-3">{line}</div>;
                    }
                    // Destaque para refeições (emojis)
                    if (line.includes('☀️') || line.includes('🥤') || line.includes('🍽️') || line.includes('⚡') || line.includes('💪') || line.includes('🍕') || line.includes('🌙')) {
                      return <div key={idx} className="text-yellow-400 font-bold mt-4">{line}</div>;
                    }
                    // Destaque para itens com bullet
                    if (line.trim().startsWith('•')) {
                      return <div key={idx} className="text-green-400 ml-4">{line}</div>;
                    }
                    // Destaque para totais calóricos
                    if (line.includes('Total:') || line.includes('kcal')) {
                      return <div key={idx} className="text-cyan-400 ml-4 font-semibold">{line}</div>;
                    }
                    // Destaque para números de opções
                    if (/^\d+\./.test(line.trim())) {
                      return <div key={idx} className="text-purple-400 font-semibold mt-3">{line}</div>;
                    }
                    // Linha normal
                    return <div key={idx} className={line.trim() === '' ? 'h-2' : ''}>{line}</div>;
                  })}
                </div>
              </div>
            </motion.div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-12">
              <div className="text-6xl mb-4">🍽️</div>
              <p className="text-gray-400 text-lg mb-6">Nenhum plano alimentar gerado ainda</p>
              <p className="text-gray-500 mb-8">Gere sua dieta personalizada com macros detalhados</p>
              <button
                onClick={generatePlan}
                disabled={generating}
                className="bg-brand-orange hover:bg-brand-orange-hover text-white px-8 py-4 rounded-full font-bold text-lg transition-all disabled:opacity-50 inline-flex items-center gap-2"
                data-testid="generate-first-diet-button"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Gerando sua dieta...
                  </>
                ) : (
                  "🚀 Gerar Minha Dieta Personalizada"
                )}
              </button>
            </div>
          </motion.div>
        )}
      </main>

      <FeedbackButton page="Dieta" />
    </div>
  );
};

export default Diet;