"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getVersiculoDoDia } from "../lib/versiculos";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";

export default function Home() {
  const [saudacao, setSaudacao] = useState("");
  const [versiculo, setVersiculo] = useState({ texto: "", referencia: "", reflexao: "" });
  const [dataAtual, setDataAtual] = useState("");

  useEffect(() => {
    const hora = new Date().getHours();
    if (hora < 12) setSaudacao("Bom dia");
    else if (hora < 18) setSaudacao("Boa tarde");
    else setSaudacao("Boa noite");

    setVersiculo(getVersiculoDoDia() as any);
    
    const dataFormatada = new Date().toLocaleDateString("pt-BR", { 
      weekday: "long", year: "numeric", month: "long", day: "numeric" 
    });
    setDataAtual(dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1));
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* Efeitos de fundo (Luzes vermelhas) */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-red-600 rounded-full blur-[150px] opacity-10"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-red-600 rounded-full blur-[150px] opacity-10"></div>

      <div className="w-full max-w-5xl relative z-10 flex flex-col items-center mt-10">
        
        {/* Cabeçalho do Topo */}
        <div className="flex justify-between w-full items-center mb-12 px-4">
          <div className="flex items-center gap-4">
            <div className="bg-white p-2 rounded-xl shadow-lg">
              <img src="/logo-color.png" alt="CT Okinawa" className="h-12 w-auto object-contain" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">CT OKINAWA</h1>
              <p className="text-xs text-red-500 font-bold tracking-widest uppercase">Gestão</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-gray-900/50 backdrop-blur-md px-4 py-2 rounded-full border border-gray-800">
            <ShieldCheck size={16} className="text-red-500"/>
            <span className="text-gray-300 text-sm font-medium">{dataAtual}</span>
          </div>
        </div>

        {/* Área Principal (Versículo e Reflexão) */}
        <div className="text-center w-full mb-12">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">{saudacao}, Equipe!</h2>
          
          {/* Versículo Gigante */}
          <div className="relative mb-10">
            <p className="text-gray-100 text-3xl md:text-5xl italic leading-snug font-serif px-4 md:px-12 drop-shadow-lg">
              "{versiculo.texto}"
            </p>
            <p className="text-red-400 font-bold text-lg tracking-widest uppercase mt-6">
              — {versiculo.referencia} —
            </p>
          </div>

          {/* Comentário de IA (Reflexão) */}
          <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 md:p-8 max-w-3xl mx-auto border border-white/10 shadow-xl text-left flex items-start gap-4">
            <div className="bg-red-600/20 p-3 rounded-full shrink-0">
              <Sparkles className="text-red-500" size={24} />
            </div>
            <div>
              <p className="text-red-400 text-xs font-bold uppercase tracking-wider mb-2">Reflexão do Dia</p>
              <p className="text-gray-300 text-base md:text-lg leading-relaxed">
                {versiculo.reflexao}
              </p>
            </div>
          </div>
        </div>

        {/* Botão de Acesso */}
        <div className="flex flex-col md:flex-row gap-4 w-full max-w-md mx-auto mb-12 px-4">
          <Link
            href="/dashboard"
            className="flex-1 inline-flex items-center justify-center gap-3 bg-red-600 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-red-700 transition-all shadow-lg shadow-red-900/50 hover:scale-105 active:scale-95"
          >
            Acessar o Sistema <ArrowRight size={22} />
          </Link>
        </div>

        <div className="text-gray-600 text-xs font-medium uppercase tracking-widest text-center pb-8">
          Sistema de Gestão • Versão 2.0
        </div>
      </div>
    </div>
  );
}