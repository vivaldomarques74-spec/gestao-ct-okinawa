
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { 
  Home, DollarSign, UserPlus, ShoppingBag, Calendar, 
  Bell, BarChart3, Database, Users, Key, 
  Handshake, Package, Boxes, GraduationCap, School, 
  UserCog, Gift, FileText, Stethoscope, 
  CalendarDays, TrendingDown, UserCheck, Lock, Menu, X, LogOut
} from "lucide-react"

const menuAtendimento = [
  { href: "/dashboard", icon: Home, label: "Dashboard" },
  { href: "/caixa", icon: DollarSign, label: "Caixa" },
  { href: "/matricula", icon: UserPlus, label: "Matrícula" },
  { href: "/mensalidades", icon: Calendar, label: "Mensalidades" },
  { href: "/pdv", icon: ShoppingBag, label: "PDV" },
  { href: "/alertas", icon: Bell, label: "Alertas" },
]

const menuAdmin = [
  { href: "/financeiro", icon: BarChart3, label: "Financeiro" },
  { href: "/despesas", icon: TrendingDown, label: "Despesas" },
  { href: "/registros", icon: Database, label: "Registros" },
  { href: "/relatorios", icon: Users, label: "Relatórios" },
  { href: "/parceiro-matricula", icon: UserCheck, label: "Alunos Parceiros" },
  { href: "/parceiros", icon: Package, label: "Gestão Parceiros" },
  { href: "/escolas", icon: School, label: "Escolas" },
  { href: "/professores", icon: UserCog, label: "Profissionais" },
  { href: "/saude", icon: CalendarDays, label: "Agenda Saúde" },
  { href: "/profissionais-saude", icon: Stethoscope, label: "Prof. Saúde" },
  { href: "/modalidades", icon: GraduationCap, label: "Modalidades" },
  { href: "/turmas", icon: School, label: "Turmas" },
  { href: "/produtos", icon: Boxes, label: "Produtos" },
  { href: "/estoque", icon: Package, label: "Estoque" },
  { href: "/convenios", icon: Handshake, label: "Convênios" },
  { href: "/sorteios", icon: Gift, label: "Sorteios" },
  { href: "/termos-pendentes", icon: FileText, label: "Termos" },
  { href: "/operadores", icon: Key, label: "Operadores" },
]

export default function Topbar() {
  const pathname = usePathname()
  const [isAdmin, setIsAdmin] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [senha, setSenha] = useState("")
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    async function verificarAdmin() {
      try {
        const resposta = await fetch("/api/admin", {
          credentials: "include",
          cache: "no-store"
        })
        setIsAdmin(resposta.ok)
      } catch {
        setIsAdmin(false)
      }
    }

    verificarAdmin()
  }, [])

  async function handleAdminClick() {
    if (isAdmin) {
      try {
        await fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ action: "logout" })
        })
      } finally {
        setIsAdmin(false)
        if (pathname !== "/dashboard") {
          window.location.href = "/dashboard"
        }
      }
    } else {
      setShowModal(true)
    }
  }

  async function autenticarAdmin(e: React.FormEvent) {
    e.preventDefault()

    try {
      const resposta = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "login", senha })
      })

      const resultado = await resposta.json()
      if (!resposta.ok) throw new Error(resultado.error || "Senha incorreta!")

      setIsAdmin(true)
      setShowModal(false)
      setSenha("")
    } catch (error: any) {
      alert(error.message || "Erro ao autenticar administrador.")
    }
  }

  async function sairDoSistema() {
    if (!confirm("Deseja realmente sair do sistema?")) return

    try {
      await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "logout" })
      })
    } finally {
      localStorage.removeItem("auth_token")
      localStorage.removeItem("admin_ok")
      window.location.href = "/"
    }
  }

  const isActive = (href: string) => pathname === href

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-400 mx-auto px-4 h-16 flex items-center justify-between">
        
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="bg-red-600 p-1.5 rounded-lg shadow-sm">
            <img src="/logo-color.png" alt="Logo" className="h-7 w-auto" />
          </div>
          <div className="hidden md:block">
            <h1 className="text-lg font-black tracking-tight text-gray-900 leading-tight">CT OKINAWA</h1>
            <p className="text-[10px] text-red-600 font-bold uppercase tracking-widest">Gestão</p>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {menuAtendimento.map((item) => (
            <Link key={item.href} href={item.href} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive(item.href) ? "bg-red-50 text-red-600" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`}>
              <item.icon size={16} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/* BOTÃO INÍCIO (Tela do Versículo) */}
          <Link href="/" className="hidden md:flex items-center justify-center p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 rounded-lg transition-colors" title="Ir para o Início">
            <Home size={20} />
          </Link>

          {/* BOTÃO ADMIN */}
          <button 
            onClick={handleAdminClick}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all border ${isAdmin ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"}`}
          >
            <Lock size={16} /> 
            <span className="hidden md:inline">{isAdmin ? "Sair do Admin" : "Admin"}</span>
          </button>

          {/* BOTÃO SAIR DO SISTEMA */}
          <button 
            onClick={sairDoSistema}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-all bg-red-50 text-red-600 hover:bg-red-100"
            title="Sair do Sistema"
          >
            <LogOut size={16} />
            <span className="hidden md:inline">Sair</span>
          </button>
          
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="lg:hidden p-2 text-gray-600">
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isAdmin && (
        <div className="hidden lg:block bg-gray-900 border-t border-gray-800">
          <div className="max-w-400 mx-auto px-4 py-2 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-2 py-1 border-r border-gray-700 pr-4">Administração</span>
            {menuAdmin.map((item) => (
              <Link key={item.href} href={item.href} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${isActive(item.href) ? "bg-red-600 text-white" : "text-gray-300 hover:bg-gray-800 hover:text-white"}`}>
                <item.icon size={14} />
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {isMobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-gray-200 absolute w-full shadow-xl h-[calc(100vh-64px)] overflow-y-auto">
          <div className="p-4 space-y-1">
            <p className="text-xs font-bold text-gray-400 mb-2 mt-2">SECRETARIA</p>
            {menuAtendimento.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-3 rounded-xl font-medium ${isActive(item.href) ? "bg-red-50 text-red-600" : "text-gray-700 hover:bg-gray-50"}`}>
                <item.icon size={20} /> {item.label}
              </Link>
            ))}
            
            {isAdmin && (
              <>
                <p className="text-xs font-bold text-gray-400 mb-2 mt-6">ADMINISTRAÇÃO</p>
                {menuAdmin.map((item) => (
                  <Link key={item.href} href={item.href} onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-3 rounded-xl font-medium ${isActive(item.href) ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-50"}`}>
                    <item.icon size={20} /> {item.label}
                  </Link>
                ))}
              </>
            )}
            
            <div className="mt-6 pt-4 border-t">
              <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-3 rounded-xl font-medium text-gray-700 hover:bg-gray-50">
                <Home size={20} /> Início
              </Link>
              <button onClick={sairDoSistema} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl font-medium text-red-600 hover:bg-red-50 text-left">
                <LogOut size={20} /> Sair do Sistema
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-100 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
            <div className="bg-gray-900 p-6 text-center">
              <Lock className="mx-auto text-red-500 mb-2" size={32} />
              <h2 className="text-xl font-bold text-white">Acesso Restrito</h2>
              <p className="text-gray-400 text-sm mt-1">Área exclusiva da diretoria</p>
            </div>
            <form onSubmit={autenticarAdmin} className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Senha de Administrador</label>
                <input 
                  type="password" 
                  autoFocus
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition" 
                  placeholder="Digite a senha..."
                  value={senha}
                  onChange={e => setSenha(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 rounded-lg transition">
                  Cancelar
                </button>
                <button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition">
                  Entrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  )
}
