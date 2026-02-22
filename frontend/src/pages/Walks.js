import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Footprints, Clock, MapPin } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import FeedbackButton from "../components/FeedbackButton";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Walks = () => {
  const navigate = useNavigate();
  const [walks, setWalks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newWalk, setNewWalk] = useState({ distance_km: "", time_minutes: "" });

  useEffect(() => {
    fetchWalks();
  }, []);

  const fetchWalks = async () => {
    try {
      const res = await fetch(`${API}/walks`, { credentials: "include" });
      const data = await res.json();
      setWalks(data);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const createWalk = async () => {
    if (!newWalk.distance_km || !newWalk.time_minutes) {
      toast.error("Preencha todos os campos");
      return;
    }

    try {
      await fetch(`${API}/walks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          distance_km: parseFloat(newWalk.distance_km),
          time_minutes: parseInt(newWalk.time_minutes),
        }),
      });
      toast.success("Caminhada registrada!");
      setShowModal(false);
      setNewWalk({ distance_km: "", time_minutes: "" });
      fetchWalks();
    } catch (error) {
      toast.error("Erro ao registrar caminhada");
    }
  };

  const totalDistance = walks.reduce((sum, walk) => sum + walk.distance_km, 0);
  const totalTime = walks.reduce((sum, walk) => sum + walk.time_minutes, 0);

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
            <h1 className="text-3xl font-bold text-white font-heading">Minhas Caminhadas</h1>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white transition-all"
              data-testid="add-walk-button"
            >
              <Plus className="w-5 h-5" />
              Registrar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6"
            data-testid="total-distance-card"
          >
            <div className="flex items-center gap-3 mb-2">
              <MapPin className="w-6 h-6 text-brand-orange" />
              <h3 className="text-white font-semibold">Distância Total</h3>
            </div>
            <p className="text-4xl font-bold text-brand-orange">{totalDistance.toFixed(1)} km</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6"
            data-testid="total-time-card"
          >
            <div className="flex items-center gap-3 mb-2">
              <Clock className="w-6 h-6 text-green-400" />
              <h3 className="text-white font-semibold">Tempo Total</h3>
            </div>
            <p className="text-4xl font-bold text-green-400">{totalTime} min</p>
          </motion.div>
        </div>

        {/* Walk List */}
        {walks.length === 0 ? (
          <div className="text-center py-12">
            <Footprints className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 mb-4">Nenhuma caminhada registrada</p>
            <button
              onClick={() => setShowModal(true)}
              className="bg-brand-orange hover:bg-brand-orange-hover text-white px-6 py-3 rounded-full font-bold transition-all"
            >
              Registrar Primeira Caminhada
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {walks.map((walk, idx) => (
              <motion.div
                key={walk.walk_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6"
                data-testid={`walk-card-${idx}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-teal-500/20 rounded-xl">
                      <Footprints className="w-6 h-6 text-teal-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-4 mb-1">
                        <span className="text-white font-semibold text-lg">{walk.distance_km} km</span>
                        <span className="text-gray-400">•</span>
                        <span className="text-gray-300">{walk.time_minutes} min</span>
                      </div>
                      <p className="text-gray-400 text-sm">
                        {new Date(walk.date).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-400 text-sm">Velocidade média</p>
                    <p className="text-white font-semibold">
                      {((walk.distance_km / walk.time_minutes) * 60).toFixed(1)} km/h
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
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
            data-testid="walk-modal"
          >
            <h2 className="text-2xl font-bold text-white mb-6">Registrar Caminhada</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Distância (km)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newWalk.distance_km}
                  onChange={(e) => setNewWalk({ ...newWalk, distance_km: e.target.value })}
                  className="w-full bg-brand-obsidian rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  placeholder="5.0"
                  data-testid="walk-distance-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Tempo (minutos)</label>
                <input
                  type="number"
                  value={newWalk.time_minutes}
                  onChange={(e) => setNewWalk({ ...newWalk, time_minutes: e.target.value })}
                  className="w-full bg-brand-obsidian rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  placeholder="30"
                  data-testid="walk-time-input"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-3 rounded-full border border-brand-obsidian-border text-gray-300 hover:border-gray-500 transition-all"
                data-testid="cancel-walk-button"
              >
                Cancelar
              </button>
              <button
                onClick={createWalk}
                className="flex-1 px-4 py-3 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white font-bold transition-all"
                data-testid="submit-walk-button"
              >
                Registrar
              </button>
            </div>
          </motion.div>
        </div>
      )}
      
      <FeedbackButton page="Caminhadas" />
    </div>
  );
};

export default Walks;