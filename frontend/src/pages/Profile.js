import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, Mail, Calendar, Activity } from "lucide-react";
import { motion } from "framer-motion";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const userRes = await fetch(`${API}/auth/me`, { credentials: "include" });
      const userData = await userRes.json();
      setUser(userData);

      const profileRes = await fetch(`${API}/onboarding/profile`, { credentials: "include" });
      const profileData = await profileRes.json();
      setProfile(profileData);
    } catch (error) {
      console.error("Error:", error);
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
          <h1 className="text-3xl font-bold text-white font-heading">Meu Perfil</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* User Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-8 mb-6"
          data-testid="user-info-card"
        >
          <div className="flex items-center gap-6">
            {user?.picture ? (
              <img src={user.picture} alt="Profile" className="w-24 h-24 rounded-full" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-brand-orange flex items-center justify-center">
                <User className="w-12 h-12 text-white" />
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-white mb-2">{user?.name}</h2>
              <div className="flex items-center gap-2 text-gray-400">
                <Mail className="w-4 h-4" />
                <span>{user?.email}</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Profile Details */}
        {profile?.age && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-8"
            data-testid="profile-details-card"
          >
            <h3 className="text-xl font-bold text-white mb-6">Dados do Perfil</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-brand-orange mt-1" />
                <div>
                  <p className="text-gray-400 text-sm">Idade</p>
                  <p className="text-white font-semibold">{profile.age} anos</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Activity className="w-5 h-5 text-brand-orange mt-1" />
                <div>
                  <p className="text-gray-400 text-sm">Altura</p>
                  <p className="text-white font-semibold">{profile.height} cm</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Activity className="w-5 h-5 text-brand-orange mt-1" />
                <div>
                  <p className="text-gray-400 text-sm">Peso</p>
                  <p className="text-white font-semibold">{profile.weight} kg</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Activity className="w-5 h-5 text-brand-orange mt-1" />
                <div>
                  <p className="text-gray-400 text-sm">Nível</p>
                  <p className="text-white font-semibold">{profile.level}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Activity className="w-5 h-5 text-brand-orange mt-1" />
                <div>
                  <p className="text-gray-400 text-sm">Tipo</p>
                  <p className="text-white font-semibold">{profile.body_type}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Activity className="w-5 h-5 text-brand-orange mt-1" />
                <div>
                  <p className="text-gray-400 text-sm">Frequência</p>
                  <p className="text-white font-semibold">{profile.frequency}x por semana</p>
                </div>
              </div>
            </div>
            {profile.routine && (
              <div className="mt-6 pt-6 border-t border-brand-obsidian-border">
                <p className="text-gray-400 text-sm mb-2">Rotina</p>
                <p className="text-white">{profile.routine}</p>
              </div>
            )}
            {profile.posture_analysis && (
              <div className="mt-6 pt-6 border-t border-brand-obsidian-border">
                <p className="text-gray-400 text-sm mb-2">Análise Postural</p>
                <p className="text-white whitespace-pre-wrap">{profile.posture_analysis}</p>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default Profile;