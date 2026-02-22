import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, RefreshCw, Loader2, Droplets } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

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
      console.error("Error:", error);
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
      const data = await res.json();
      toast.success("Plano alimentar gerado!");
      fetchPlan();
    } catch (error) {
      toast.error("Erro ao gerar plano");
    } finally {
      setGenerating(false);
    }
  };

  const downloadPlan = () => {
    if (!plan) return;
    const content = plan.diet.content || JSON.stringify(plan.diet);
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plano-dieta-essencia-fit.txt";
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
            <h1 className="text-3xl font-bold text-white font-heading">Minha Dieta</h1>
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

      <main className="max-w-4xl mx-auto px-4 py-8">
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
              className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6 mb-6"
              data-testid="water-intake-card"
            >
              <div className="flex items-center gap-3">
                <Droplets className="w-8 h-8 text-blue-400" />
                <div>
                  <h3 className="text-white font-semibold text-lg">Meta de Hidratação</h3>
                  <p className="text-gray-300">
                    Beba <span className="text-blue-400 font-bold text-xl">{plan.water_intake}L</span> de água por dia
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
                <pre className="whitespace-pre-wrap text-gray-300 leading-relaxed">{plan.diet.content}</pre>
              </div>
            </motion.div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <p className="text-gray-400 mb-4">Nenhum plano alimentar gerado ainda</p>
            <button
              onClick={generatePlan}
              disabled={generating}
              className="bg-brand-orange hover:bg-brand-orange-hover text-white px-6 py-3 rounded-full font-bold transition-all disabled:opacity-50"
              data-testid="generate-first-diet-button"
            >
              {generating ? "Gerando..." : "Gerar Minha Dieta"}
            </button>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default Diet;