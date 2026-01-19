import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { AuthForm } from "@/components/auth/AuthForm";
import { Sparkles, FileText, Link2, Mic, Video, Zap } from "lucide-react";

const features = [
  { icon: FileText, title: "PDF & Documents", description: "Summarize any PDF, Word doc, or text file" },
  { icon: Video, title: "Video Content", description: "Extract insights from YouTube & social media" },
  { icon: Mic, title: "Audio Files", description: "Transcribe and summarize podcasts & meetings" },
  { icon: Link2, title: "URL Support", description: "Paste any link and get instant summaries" },
];

const Index = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-hero">
        <div className="w-12 h-12 rounded-xl gradient-liora flex items-center justify-center animate-pulse-glow">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen gradient-hero relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "1s" }} />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 min-h-screen flex flex-col">
        {/* Header */}
        <header className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-liora flex items-center justify-center shadow-liora">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">Briefara</span>
          </div>
          <div className="flex items-center gap-2 text-white/60 text-sm">
            <Zap className="w-4 h-4" />
            <span>100% Free</span>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
          {/* Left Side - Hero */}
          <div className="flex-1 text-center lg:text-left space-y-6">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
              Summarize{" "}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-emerald-400">
                Anything
              </span>
              <br />
              In Seconds
            </h1>
            <p className="text-lg text-white/70 max-w-lg mx-auto lg:mx-0">
              Upload videos, audio, documents, or paste any link. Briefara uses AI to create concise, customizable summaries instantly.
            </p>

            {/* Feature Grid */}
            <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto lg:mx-0 pt-4">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="glass-dark rounded-xl p-4 text-left hover:bg-white/10 transition-colors group"
                >
                  <feature.icon className="w-6 h-6 text-cyan-400 mb-2 group-hover:scale-110 transition-transform" />
                  <h3 className="font-medium text-white text-sm">{feature.title}</h3>
                  <p className="text-xs text-white/50 mt-1">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Side - Auth Form */}
          <div className="w-full max-w-md">
            <AuthForm />
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-white/40 text-sm">
          Powered by <span className="text-white/60 font-medium">Qlipse</span> • Created by David Douglas Asiimwe
        </footer>
      </div>
    </div>
  );
};

export default Index;
