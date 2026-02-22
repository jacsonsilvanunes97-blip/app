import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Send, Mic, MicOff, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import FeedbackButton from "../components/FeedbackButton";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Chat = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = { role: "user", message: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ message: input }),
      });
      const data = await res.json();
      const assistantMessage = { role: "assistant", message: data.response };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      toast.error("Erro ao enviar mensagem");
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioChunks = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
        await sendVoiceMessage(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setRecording(true);
      toast.success("Gravação iniciada");
    } catch (error) {
      toast.error("Erro ao acessar microfone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      toast.success("Gravação finalizada");
    }
  };

  const sendVoiceMessage = async (audioBlob) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "audio.webm");

      const res = await fetch(`${API}/chat/voice`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();

      const userMessage = { role: "user", message: data.transcription };
      const assistantMessage = { role: "assistant", message: data.response };
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
    } catch (error) {
      toast.error("Erro ao processar áudio");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-obsidian dark-theme flex flex-col">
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
          <h1 className="text-3xl font-bold text-white font-heading">Chat Assistente</h1>
          <p className="text-gray-400 mt-1">Tire suas dúvidas sobre treino e nutrição</p>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto mb-4 space-y-4" data-testid="chat-messages-container">
          {messages.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-400">Comece uma conversa!</p>
              <p className="text-gray-500 text-sm mt-2">Pergunte sobre treinos, dietas, suplementos...</p>
            </div>
          )}
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              data-testid={`chat-message-${msg.role}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-brand-orange text-white"
                    : "bg-brand-obsidian-card border border-brand-obsidian-border text-gray-200"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.message}</p>
              </div>
            </motion.div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl px-4 py-3">
                <Loader2 className="w-5 h-5 text-brand-orange animate-spin" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="bg-brand-obsidian-card border border-brand-obsidian-border rounded-2xl p-4">
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Digite sua mensagem..."
              className="flex-1 bg-brand-obsidian rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange"
              disabled={loading || recording}
              data-testid="chat-input"
            />
            <button
              onClick={recording ? stopRecording : startRecording}
              className={`p-3 rounded-xl transition-all ${
                recording
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-brand-obsidian-card border border-brand-obsidian-border text-gray-300 hover:text-brand-orange hover:border-brand-orange"
              }`}
              data-testid="voice-button"
            >
              {recording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <button
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              className="p-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="send-message-button"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </main>
      
      <FeedbackButton page="Chat" />
    </div>
  );
};

export default Chat;