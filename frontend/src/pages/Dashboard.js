import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Dumbbell, Utensils, MessageSquare, Target, Droplets, Footprints, User, LogOut } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [waterIntake, setWaterIntake] = useState(0);
  const [todayWalk, setTodayWalk] = useState(null);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const userRes = await fetch(`${API}/auth/me`, { credentials: "include" });
      const userData = await userRes.json();
      setUser(userData);

      const profileRes = await fetch(`${API}/onboarding/profile`, { credentials: "include" });
      const profileData = await profileRes.json();
      setProfile(profileData);

      const dietRes = await fetch(`${API}/diet`, { credentials: "include" });
      const dietData = await dietRes.json();
      if (dietData.water_intake) setWaterIntake(dietData.water_intake);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      toast.success("Logout realizado");
      navigate("/login");
    } catch (error) {
      toast.error("Erro ao fazer logout");
    }
  };

  const quickActions = [
    { icon: <Dumbbell className="w-6 h-6" />, label: "Meu Treino", path: "/workout", color: "bg-orange-500" },
    { icon: <Utensils className="w-6 h-6" />, label: "Minha Dieta", path: "/diet", color: "bg-green-500" },
    { icon: <MessageSquare className="w-6 h-6" />, label: "Chatbot", path: "/chat", color: "bg-blue-500" },
    { icon: <Target className="w-6 h-6" />, label: "Metas", path: "/goals", color: "bg-purple-500" },
    { icon: <Footprints className="w-6 h-6" />, label: "Caminhadas", path: "/walks", color: "bg-teal-500" },
    { icon: <User className="w-6 h-6" />, label: "Perfil", path: "/profile", color: "bg-gray-500" },
  ];

  return (
    <div className="min-h-screen bg-brand-obsidian dark-theme">
      {/* Header */}
      <header className="bg-brand-obsidian-card border-b border-brand-obsidian-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white font-heading">
                Olá, <span className="text-brand-orange">{user?.name?.split(" ")[0]}</span>!
              </h1>
              <p className="text-gray-400 mt-1">Bem-vindo ao seu painel Essência Fit</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-brand-obsidian-border hover:border-brand-orange text-gray-300 hover:text-brand-orange transition-all"
              data-testid="logout-button"
            >
              <LogOut className="w-5 h-5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Card */}
        {!profile?.age && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-brand-orange to-orange-600 rounded-2xl p-8 mb-8 text-white"
            data-testid="welcome-card"
          >
            <h2 className="text-2xl font-bold mb-2">Complete seu perfil!</h2>
            <p className="mb-4">Preencha suas informações para receber planos personalizados</p>
            <button
              onClick={() => navigate("/onboarding")}
              className="bg-white text-brand-orange px-6 py-3 rounded-full font-bold hover:bg-gray-100 transition-all"
              data-testid="complete-profile-button"
            >
              Completar Perfil
            </button>
          </motion.div>
        )}

        {/* Stats Grid - Bento Layout */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {/* Water Intake - Spans 2 columns */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="md:col-span-2 bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6"
            data-testid="water-intake-card"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-blue-500/20 rounded-xl">
                <Droplets className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold">Hidratação Diária</h3>
                <p className="text-gray-400 text-sm">Meta: {waterIntake}L</p>
              </div>
            </div>
            <div className="h-3 bg-brand-obsidian rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 w-0" style={{ width: "0%" }}></div>
            </div>
            <p className="text-gray-400 text-sm mt-2">0L consumidos hoje</p>
          </motion.div>

          {/* Profile Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6"
            data-testid="profile-stats-card"
          >
            <h3 className="text-white font-semibold mb-3">Seu Perfil</h3>
            {profile?.age ? (
              <div className="space-y-2 text-gray-300">
                <p className="text-sm">{profile.age} anos</p>
                <p className="text-sm">{profile.height}cm • {profile.weight}kg</p>
                <p className="text-sm text-brand-orange">{profile.level}</p>
              </div>
            ) : (
              <p className="text-gray-400 text-sm">Perfil incompleto</p>
            )}
          </motion.div>

          {/* Weekly Training */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6"
            data-testid="training-frequency-card"
          >
            <h3 className="text-white font-semibold mb-3">Treinos/Semana</h3>
            <div className="text-4xl font-bold text-brand-orange mb-2">{profile?.frequency || 0}x</div>
            <p className="text-gray-400 text-sm">Meta semanal</p>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <h2 className="text-2xl font-bold text-white mb-6">Acesso Rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {quickActions.map((action, idx) => (
            <motion.button
              key={idx}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 * idx }}
              onClick={() => navigate(action.path)}
              className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-6 hover:border-brand-orange transition-all group"
              data-testid={`quick-action-${action.label.toLowerCase().replace(" ", "-")}`}
            >
              <div className={`${action.color} p-3 rounded-xl inline-flex mb-3 group-hover:scale-110 transition-transform`}>
                {action.icon}
              </div>
              <p className="text-white font-medium text-sm">{action.label}</p>
            </motion.button>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;