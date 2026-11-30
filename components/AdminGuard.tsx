
"use client"

import { useEffect, useState } from "react"
import { Lock } from "lucide-react"

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const [liberado, setLiberado] = useState(false)
  const [verificando, setVerificando] = useState(true)
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [entrando, setEntrando] = useState(false)

  useEffect(() => {
    async function verificarSessao() {
      try {
        const resposta = await fetch("/api/admin", {
          credentials: "include",
          cache: "no-store"
        })
        setLiberado(resposta.ok)
      } catch {
        setLiberado(false)
      } finally {
        setVerificando(false)
      }
    }

    verificarSessao()
  }, [])

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setErro("")
    setEntrando(true)

    try {
      const resposta = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "login",
          senha
        })
      })

      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(resultado.error || "Não foi possível entrar.")
      }

      setLiberado(true)
      setSenha("")
    } catch (error: any) {
      setErro(error.message || "Erro ao autenticar.")
    } finally {
      setEntrando(false)
    }
  }

  async function sair() {
    try {
      await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "logout" })
      })
    } finally {
      setLiberado(false)
      window.location.reload()
    }
  }

  if (verificando) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-gray-500">
        Verificando acesso administrativo...
      </div>
    )
  }

  if (!liberado) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100">
          <div className="flex justify-center mb-6">
            <div className="bg-red-100 p-3 rounded-full">
              <Lock className="text-red-600" size={32} />
            </div>
          </div>

          <h1 className="text-2xl font-bold mb-2 text-center text-gray-800">
            Acesso Restrito
          </h1>

          <p className="text-gray-500 text-center mb-6">
            Área exclusiva da diretoria
          </p>

          <form onSubmit={entrar} className="space-y-4">
            <input
              type="password"
              placeholder="Digite a senha de administrador"
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:outline-none"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              autoFocus
              required
            />

            <button
              type="submit"
              disabled={entrando}
              className="w-full bg-red-600 text-white p-3 rounded-xl font-bold hover:bg-red-700 disabled:opacity-60"
            >
              {entrando ? "Verificando..." : "Entrar no Painel"}
            </button>
          </form>

          {erro && (
            <p className="text-red-500 mt-4 text-center text-sm font-medium">
              {erro}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="bg-gray-900 text-white p-3 px-6 rounded-xl flex justify-between items-center mb-6 shadow-md">
        <div className="flex items-center gap-2 text-sm font-medium">
          <span className="bg-green-500 w-2 h-2 rounded-full animate-pulse" />
          Acesso de Administrador Ativo
        </div>

        <button
          onClick={sair}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded-lg text-sm font-bold"
        >
          Sair do Admin
        </button>
      </div>

      {children}
    </>
  )
}
