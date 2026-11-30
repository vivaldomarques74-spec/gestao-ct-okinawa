"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";

export default function LoginGuard({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  useEffect(() => {
    const auth = localStorage.getItem("auth_token");
    if (auth === "true") {
      setIsAuthenticated(true);
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  // Verifica se a URL tem algo depois de /escolas/ (ex: /escolas/ESC-TESTE)
  const isRotaPublicaEscola = pathname?.startsWith("/escolas/") && pathname !== "/escolas" && pathname !== "/escolas/";

  // Rotas que NÃO exigem a senha do sistema (Painel do Parceiro, Presença e Escolas)
  const isPublicRoute = 
    pathname === "/presenca" || 
    pathname?.startsWith("/parceiros/dashboard") || 
    isRotaPublicaEscola;

  // Se for uma rota pública, permite o acesso
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Se não for pública e não estiver logado, mostra a tela de senha do sistema
  if (!isAuthenticated) {
    return <LoginScreen onAuth={() => setIsAuthenticated(true)} />;
  }

  return <>{children}</>;
}

function LoginScreen({ onAuth }: { onAuth: () => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!senha) return;

    setLoading(true);
    setErro("");

    // Simula um pequeno delay para dar feedback visual
    setTimeout(() => {
      if (senha === "1702") {
        localStorage.setItem("auth_token", "true");
        onAuth();
      } else {
        setErro("Senha incorreta. Tente novamente.");
        setSenha("");
        setLoading(false);
      }
    }, 500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 relative overflow-hidden">
      {/* Efeitos de fundo (Luzes vermelhas) */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-red-600 rounded-full blur-[120px] opacity-20"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-red-600 rounded-full blur-[120px] opacity-20"></div>

      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-10 rounded-3xl shadow-2xl w-full max-w-md relative z-10">
        
        <div className="mb-10 text-center">
          <div className="bg-white w-24 h-24 mx-auto rounded-2xl flex items-center justify-center shadow-lg mb-6 p-2">
            <img src="/logo-color.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">CT OKINAWA</h1>
          <p className="text-gray-400 mt-2 font-medium">Gestão de Artes Marciais</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Senha de Acesso</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-500" />
              </div>
              <input
                type="password"
                placeholder="••••"
                className="w-full pl-11 pr-4 py-3 bg-black/40 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                value={senha}
                onChange={e => setSenha(e.target.value)}
                autoFocus
              />
            </div>
            {erro && <p className="text-red-400 mt-2 text-sm font-medium flex items-center gap-1"><ShieldCheck size={14}/> {erro}</p>}
          </div>

          <button
            type="submit"
            disabled={loading || !senha}
            className="w-full bg-red-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-red-700 transition-all shadow-lg shadow-red-900/50 disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
            ) : (
              "Acessar Sistema"
            )}
          </button>
        </form>

        <p className="text-center text-gray-500 text-xs mt-8">
          Área restrita. Apenas funcionários autorizados.
        </p>
      </div>
    </div>
  );
}