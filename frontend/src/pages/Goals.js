import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Target, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import FeedbackButton from "../components/FeedbackButton";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Goals = () => {
  const navigate = useNavigate();
  const [goals, setGoals] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newGoal, setNewGoal] = useState({ title: "", target: "", current: "", unit: "kg" });

  useEffect(() => {
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    try {
      const res = await fetch(`${API}/goals`, { credentials: "include" });
      const data = await res.json();
      setGoals(data);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const createGoal = async () => {
    if (!newGoal.title || !newGoal.target || !newGoal.current) {
      toast.error("Preencha todos os campos");
      return;
    }

    try {
      await fetch(`${API}/goals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...newGoal,
          target: parseFloat(newGoal.target),
          current: parseFloat(newGoal.current),
        }),
      });
      toast.success("Meta criada!");
      setShowModal(false);
      setNewGoal({ title: "", target: "", current: "", unit: "kg" });
      fetchGoals();
    } catch (error) {
      toast.error("Erro ao criar meta");
    }
  };

  const updateProgress = async (goalId, current) => {
    try {
      await fetch(`${API}/goals/${goalId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ current: parseFloat(current) }),
      });
      toast.success("Progresso atualizado!");
      fetchGoals();
    } catch (error) {
      toast.error("Erro ao atualizar");
    }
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
            <h1 className="text-3xl font-bold text-white font-heading">Metas e Desafios</h1>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white transition-all"
              data-testid="create-goal-button"
            >
              <Plus className="w-5 h-5" />
              Nova Meta
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {goals.length === 0 ? (
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 mb-4">Nenhuma meta criada ainda</p>
            <button
              onClick={() => setShowModal(true)}
              className="bg-brand-orange hover:bg-brand-orange-hover text-white px-6 py-3 rounded-full font-bold transition-all"
            >
              Criar Primeira Meta
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {goals.map((goal, idx) => {
              const progress = (goal.current / goal.target) * 100;
              return (
                <motion.div
                  key={goal.goal_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6"
                  data-testid={`goal-card-${idx}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Target className="w-6 h-6 text-brand-orange" />
                      <h3 className="text-white font-semibold text-lg">{goal.title}</h3>
                    </div>
                    {goal.completed && (
                      <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-medium">
                        Concluído
                      </span>
                    )}
                  </div>
                  <div className="mb-3">
                    <div className="flex justify-between text-sm text-gray-400 mb-2">
                      <span>{goal.current}{goal.unit}</span>
                      <span>{goal.target}{goal.unit}</span>
                    </div>
                    <div className="h-3 bg-brand-obsidian rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-orange transition-all duration-500"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      ></div>
                    </div>
                    <p className="text-gray-400 text-sm mt-2">{Math.round(progress)}% concluído</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50" onClick={() => setShowModal(false)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6 w-full max-w-md"
            data-testid="goal-modal"
          >
            <h2 className="text-2xl font-bold text-white mb-6">Nova Meta</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Título da Meta</label>
                <input
                  type="text"
                  value={newGoal.title}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                  className="w-full bg-brand-obsidian rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  placeholder="Ex: Perder peso"
                  data-testid="goal-title-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Valor Atual</label>
                  <input
                    type="number"
                    value={newGoal.current}
                    onChange={(e) => setNewGoal({ ...newGoal, current: e.target.value })}
                    className="w-full bg-brand-obsidian rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    placeholder="75"
                    data-testid="goal-current-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Meta</label>
                  <input
                    type="number"
                    value={newGoal.target}
                    onChange={(e) => setNewGoal({ ...newGoal, target: e.target.value })}
                    className="w-full bg-brand-obsidian rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    placeholder="70"
                    data-testid="goal-target-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Unidade</label>
                <select
                  value={newGoal.unit}
                  onChange={(e) => setNewGoal({ ...newGoal, unit: e.target.value })}
                  className="w-full bg-brand-obsidian rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  data-testid="goal-unit-select"
                >
                  <option value="kg">kg</option>
                  <option value="cm">cm</option>
                  <option value="rep">repetições</option>
                  <option value="min">minutos</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-3 rounded-full border border-brand-obsidian-border text-gray-300 hover:border-gray-500 transition-all"
                data-testid="cancel-goal-button"
              >
                Cancelar
              </button>
              <button
                onClick={createGoal}
                className="flex-1 px-4 py-3 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white font-bold transition-all"
                data-testid="submit-goal-button"
              >
                Criar Meta
              </button>
            </div>
          </motion.div>
        </div>
      )}
      
      <FeedbackButton page="Metas" />
    </div>
  );
};

export default Goals;