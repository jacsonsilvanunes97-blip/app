import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, RefreshCw, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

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
      console.error("Error:", error);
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
      const data = await res.json();
      toast.success("Plano de treino gerado!");
      fetchPlan();
    } catch (error) {
      toast.error("Erro ao gerar plano");
    } finally {
      setGenerating(false);
    }
  };

  const downloadPlan = () => {
    if (!plan) return;
    const content = plan.plan.content || JSON.stringify(plan.plan);
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plano-treino-essencia-fit.txt";
    a.click();
    toast.success("Download iniciado!");
  };

  return (
    <div className="min-h-screen bg-brand-obsidian dark-theme">
      <header className="bg-brand-obsidian-card border-b border-brand-obsidian-border">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-gray-300 hover:text-white transition-all mb-4"
            data-testid="back-button"
          >
            <ArrowLeft className="w-5 h-5" />
            Voltar
          </button>
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white font-heading">Meu Treino</h1>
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

      <main className="max-w-4xl mx-auto px-4 py-8">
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
              <span className="inline-block px-3 py-1 bg-brand-orange/20 text-brand-orange rounded-full text-sm font-medium mb-4">
                Periodização: {plan.periodization}
              </span>
            </div>
            <div className="prose prose-invert max-w-none">
              <pre className="whitespace-pre-wrap text-gray-300 leading-relaxed">{plan.plan.content}</pre>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <p className="text-gray-400 mb-4">Nenhum plano de treino gerado ainda</p>
            <button
              onClick={generatePlan}
              disabled={generating}
              className="bg-brand-orange hover:bg-brand-orange-hover text-white px-6 py-3 rounded-full font-bold transition-all disabled:opacity-50"
              data-testid="generate-first-workout-button"
            >
              {generating ? "Gerando..." : "Gerar Meu Plano"}
            </button>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default Workout;