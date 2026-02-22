import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, ChevronRight, ChevronLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    age: "",
    height: "",
    weight: "",
    level: "",
    body_type: "",
    frequency: "",
    routine: "",
  });
  const [photos, setPhotos] = useState({
    front: null,
    back: null,
    right: null,
    left: null,
  });

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handlePhotoUpload = (position, file) => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotos({ ...photos, [position]: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const canProceed = () => {
    if (step === 1) {
      return formData.age !== "" && formData.age > 0 && 
             formData.height !== "" && formData.height > 0 && 
             formData.weight !== "" && formData.weight > 0;
    }
    if (step === 2) {
      return formData.level !== "" && formData.body_type !== "";
    }
    if (step === 3) {
      return formData.frequency !== "" && formData.routine.trim() !== "";
    }
    if (step === 4) {
      return photos.front && photos.back && photos.right && photos.left;
    }
    return true;
  };

  const nextStep = () => {
    if (canProceed()) {
      setStep(step + 1);
    } else {
      toast.error("Preencha todos os campos para continuar");
    }
  };

  const prevStep = () => setStep(step - 1);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await fetch(`${API}/onboarding/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      await fetch(`${API}/onboarding/upload-photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(photos),
      });

      toast.success("Perfil criado! Gerando seu plano personalizado...");
      
      const analysisRes = await fetch(`${API}/ai/analyze-body`, {
        method: "POST",
        credentials: "include",
      });
      
      const workoutRes = await fetch(`${API}/ai/generate-workout`, {
        method: "POST",
        credentials: "include",
      });
      
      const dietRes = await fetch(`${API}/ai/generate-diet`, {
        method: "POST",
        credentials: "include",
      });

      toast.success("Plano personalizado criado com sucesso!");
      navigate("/dashboard");
    } catch (error) {
      toast.error("Erro ao criar perfil. Tente novamente.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-cream flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-medium text-brand-obsidian">Passo {step} de 5</span>
            <span className="text-sm text-gray-600">{Math.round((step / 5) * 100)}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-brand-orange"
              initial={{ width: "0%" }}
              animate={{ width: `${(step / 5) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Steps Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-3xl shadow-xl p-8 md:p-12"
            data-testid={`onboarding-step-${step}`}
          >
            {step === 1 && (
              <div className="space-y-6">
                <h2 className="text-3xl font-bold text-brand-obsidian font-heading">Dados Básicos</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Idade</label>
                  <input
                    type="number"
                    value={formData.age}
                    onChange={(e) => handleInputChange("age", e.target.value)}
                    className="w-full h-14 rounded-xl border-gray-200 bg-white px-4 text-lg focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                    placeholder="25"
                    data-testid="onboarding-age-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Altura (cm)</label>
                  <input
                    type="number"
                    value={formData.height}
                    onChange={(e) => handleInputChange("height", e.target.value)}
                    className="w-full h-14 rounded-xl border-gray-200 bg-white px-4 text-lg focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                    placeholder="175"
                    data-testid="onboarding-height-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Peso (kg)</label>
                  <input
                    type="number"
                    value={formData.weight}
                    onChange={(e) => handleInputChange("weight", e.target.value)}
                    className="w-full h-14 rounded-xl border-gray-200 bg-white px-4 text-lg focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all"
                    placeholder="75"
                    data-testid="onboarding-weight-input"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <h2 className="text-3xl font-bold text-brand-obsidian font-heading">Nível e Tipo</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Seu nível de treinamento</label>
                  <div className="grid grid-cols-3 gap-3">
                    {["Iniciante", "Intermediário", "Avançado"].map((level) => (
                      <button
                        key={level}
                        onClick={() => handleInputChange("level", level)}
                        className={`py-4 px-4 rounded-xl border-2 font-semibold transition-all ${
                          formData.level === level
                            ? "border-brand-orange bg-brand-orange-light text-brand-orange"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        data-testid={`level-button-${level.toLowerCase()}`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Você é</label>
                  <div className="grid grid-cols-2 gap-3">
                    {["Natural", "Hormonizado(a)"].map((type) => (
                      <button
                        key={type}
                        onClick={() => handleInputChange("body_type", type)}
                        className={`py-4 px-4 rounded-xl border-2 font-semibold transition-all ${
                          formData.body_type === type
                            ? "border-brand-orange bg-brand-orange-light text-brand-orange"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        data-testid={`body-type-button-${type.toLowerCase()}`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <h2 className="text-3xl font-bold text-brand-obsidian font-heading">Rotina de Treino</h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Quantas vezes por semana pode treinar?</label>
                  <div className="grid grid-cols-4 gap-3">
                    {[3, 4, 5, 6].map((freq) => (
                      <button
                        key={freq}
                        onClick={() => handleInputChange("frequency", freq)}
                        className={`py-4 px-4 rounded-xl border-2 font-bold text-xl transition-all ${
                          formData.frequency === freq
                            ? "border-brand-orange bg-brand-orange-light text-brand-orange"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        data-testid={`frequency-button-${freq}`}
                      >
                        {freq}x
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Descreva sua rotina diária</label>
                  <textarea
                    value={formData.routine}
                    onChange={(e) => handleInputChange("routine", e.target.value)}
                    className="w-full h-32 rounded-xl border-gray-200 bg-white px-4 py-3 text-lg focus:ring-2 focus:ring-brand-orange focus:border-transparent transition-all resize-none"
                    placeholder="Ex: Trabalho das 9h às 18h, acordo às 7h, disponível para treinar à noite..."
                    data-testid="routine-textarea"
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6">
                <h2 className="text-3xl font-bold text-brand-obsidian font-heading">Fotos do Físico</h2>
                <p className="text-gray-600">Tire 4 fotos para análise postural completa</p>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { key: "front", label: "Frente" },
                    { key: "back", label: "Costas" },
                    { key: "right", label: "Lado Direito" },
                    { key: "left", label: "Lado Esquerdo" },
                  ].map((position) => (
                    <div key={position.key} className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(position.key, e.target.files[0])}
                        className="hidden"
                        id={`photo-${position.key}`}
                      />
                      <label
                        htmlFor={`photo-${position.key}`}
                        className="block aspect-[3/4] border-2 border-dashed border-gray-300 rounded-xl hover:border-brand-orange cursor-pointer transition-all overflow-hidden"
                        data-testid={`photo-upload-${position.key}`}
                      >
                        {photos[position.key] ? (
                          <img src={photos[position.key]} alt={position.label} className="w-full h-full object-cover" />
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <Camera className="w-12 h-12 mb-2" />
                            <span className="text-sm font-medium">{position.label}</span>
                          </div>
                        )}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-6 text-center">
                <h2 className="text-3xl font-bold text-brand-obsidian font-heading">Tudo pronto!</h2>
                <p className="text-gray-600 text-lg">
                  Vamos gerar seu plano personalizado de treino e dieta com base em suas informações e análise corporal.
                </p>
                <div className="bg-brand-orange-light rounded-2xl p-6 text-left">
                  <h3 className="font-semibold text-brand-obsidian mb-3">Resumo do seu perfil:</h3>
                  <ul className="space-y-2 text-gray-700">
                    <li>• {formData.age} anos, {formData.height}cm, {formData.weight}kg</li>
                    <li>• Nível: {formData.level}</li>
                    <li>• Tipo: {formData.body_type}</li>
                    <li>• Treino: {formData.frequency}x por semana</li>
                    <li>• {Object.values(photos).filter(Boolean).length}/4 fotos enviadas</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-4 mt-8">
              {step > 1 && (
                <button
                  onClick={prevStep}
                  className="flex items-center gap-2 px-6 py-3 rounded-full border-2 border-gray-300 hover:border-gray-400 transition-all"
                  data-testid="onboarding-back-button"
                >
                  <ChevronLeft className="w-5 h-5" />
                  Voltar
                </button>
              )}
              {step < 5 ? (
                <button
                  onClick={nextStep}
                  disabled={!canProceed()}
                  className="flex-1 flex items-center justify-center gap-2 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-full font-bold px-8 py-4 shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="onboarding-next-button"
                >
                  Próximo
                  <ChevronRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-full font-bold px-8 py-4 shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50"
                  data-testid="onboarding-submit-button"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Gerando seu plano...
                    </>
                  ) : (
                    "Finalizar"
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Onboarding;
