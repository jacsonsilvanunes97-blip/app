import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Dumbbell, Utensils, Droplets, MessageSquare, Target, Footprints } from "lucide-react";

const Landing = () => {
  const navigate = useNavigate();

  const features = [
    { icon: <Dumbbell className="w-8 h-8" />, title: "Treinos Personalizados", description: "Planos de treino com periodização baseados no seu perfil" },
    { icon: <Utensils className="w-8 h-8" />, title: "Dieta Personalizada", description: "Cardápios fit adaptados aos seus objetivos" },
    { icon: <MessageSquare className="w-8 h-8" />, title: "Chatbot IA", description: "Assistente pessoal por texto e voz" },
    { icon: <Droplets className="w-8 h-8" />, title: "Tracking de Água", description: "Monitore sua hidratação diária" },
    { icon: <Target className="w-8 h-8" />, title: "Metas e Desafios", description: "Acompanhe seu progresso" },
    { icon: <Footprints className="w-8 h-8" />, title: "Registro de Caminhadas", description: "Monitore km e tempo" },
  ];

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1571019613723-c7e5b75bd4c6?crop=entropy&cs=srgb&fm=jpg&q=85"
            alt="Workout"
            className="w-full h-full object-cover opacity-20"
          />
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-5xl md:text-7xl font-bold text-brand-obsidian font-heading tracking-tight mb-6"
            data-testid="landing-hero-title"
          >
            Essência <span className="text-brand-orange">Fit</span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl md:text-2xl text-gray-700 mb-12 max-w-2xl mx-auto leading-relaxed"
            data-testid="landing-hero-subtitle"
          >
            Transforme seu corpo com treinos e dietas personalizadas por IA
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex gap-4 justify-center"
          >
            <button
              onClick={() => navigate("/login")}
              className="bg-brand-orange hover:bg-brand-orange-hover text-white rounded-full font-bold px-10 py-5 text-lg shadow-lg hover:shadow-xl transition-all active:scale-95"
              data-testid="landing-cta-button"
            >
              Começar Agora
            </button>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl md:text-5xl font-bold text-center text-brand-obsidian mb-16 font-heading">
            Recursos do App
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="bg-white border border-gray-100 shadow-sm rounded-2xl p-8 hover:shadow-md transition-shadow"
                data-testid={`feature-card-${idx}`}
              >
                <div className="text-brand-orange mb-4">{feature.icon}</div>
                <h3 className="text-2xl font-semibold text-brand-obsidian mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-brand-cream">
        <div className="max-w-4xl mx-auto text-center px-4">
          <h2 className="text-4xl md:text-5xl font-bold text-brand-obsidian mb-6 font-heading">
            Pronto para transformar seu corpo?
          </h2>
          <p className="text-xl text-gray-700 mb-8">
            Junte-se a milhares de pessoas que já alcançaram seus objetivos
          </p>
          <button
            onClick={() => navigate("/login")}
            className="bg-brand-orange hover:bg-brand-orange-hover text-white rounded-full font-bold px-10 py-5 text-lg shadow-lg hover:shadow-xl transition-all active:scale-95"
            data-testid="landing-footer-cta-button"
          >
            Começar Gratuitamente
          </button>
        </div>
      </section>
    </div>
  );
};

export default Landing;