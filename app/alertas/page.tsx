"use client"

import { useEffect, useState } from "react"
import { supabase } from "../../lib/supabase"
import { MessageCircle, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react"

type AlertaItem = {
  id: string
  aluno_nome: string
  aluno_menor: boolean
  responsavel_nome: string | null
  telefone: string
  vencimento: string
  valor: number
  diasDiferenca: number
  jaAvisado: boolean
  dataAviso: string | null
}

export default function Alertas() {
  const [alertas, setAlertas] = useState<{ [key: string]: AlertaItem[] }>({
    "🚫 Bloqueio (Mais de 5 dias atrasado)": [],
    "🚨 Atrasado 2 a 4 dias": [],
    "🔴 Vence hoje": [],
    "🟠 Vence em 2 dias": [],
    "🟡 Vence em 5 dias": []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    carregarAlertas()
  }, [])

  async function carregarAlertas() {
    setLoading(true)
    
    const hoje = new Date()
    // Pega a data de hoje no fuso do Brasil (YYYY-MM-DD)
    const hojeStr = hoje.toLocaleDateString('en-CA')
    const hojeMeiaNoite = new Date(hojeStr + "T12:00:00")

    const { data: mensalidades, error } = await supabase
      .from("mensalidades")
      .select(`id, vencimento, valor, ultimo_aviso_enviado, alunos ( nome, menor, responsavel_nome, whatsapp, whatsapp_responsavel )`)
      .eq("status", "pendente")

    if (error) {
      console.error("Erro ao buscar mensalidades:", error)
      alert("Erro ao buscar alertas: " + error.message)
      setLoading(false)
      return
    }

    const novosGrupos: any = {
      "🚫 Bloqueio (Mais de 5 dias atrasado)": [],
      "🚨 Atrasado 2 a 4 dias": [],
      "🔴 Vence hoje": [],
      "🟠 Vence em 2 dias": [],
      "🟡 Vence em 5 dias": []
    }

    mensalidades?.forEach((m) => {
      const aluno = m.alunos as any
      if (!aluno) return

      // Pega APENAS a parte da data do vencimento (YYYY-MM-DD)
      const vencimentoStr = String(m.vencimento).split("T")[0]
      const vencimentoMeiaNoite = new Date(vencimentoStr + "T12:00:00")
      
      // Calcula a diferença em dias baseada em horários fixos (meio-dia)
      const diffEmDias = Math.round((vencimentoMeiaNoite.getTime() - hojeMeiaNoite.getTime()) / (1000 * 60 * 60 * 24))

      let grupo = null
      // Se for atraso
      if (diffEmDias <= -5) grupo = "🚫 Bloqueio (Mais de 5 dias atrasado)"
      else if (diffEmDias <= -2 && diffEmDias > -5) grupo = "🚨 Atrasado 2 a 4 dias"
      
      // Se for futuro ou hoje
      else if (diffEmDias === 0) grupo = "🔴 Vence hoje"
      else if (diffEmDias === 2) grupo = "🟠 Vence em 2 dias"
      else if (diffEmDias === 5) grupo = "🟡 Vence em 5 dias"

      if (grupo) {
        let telefone = aluno.menor ? aluno.whatsapp_responsavel : aluno.whatsapp
        if (!telefone) telefone = aluno.whatsapp

        novosGrupos[grupo].push({
          id: m.id,
          aluno_nome: aluno.nome,
          aluno_menor: aluno.menor,
          responsavel_nome: aluno.responsavel_nome,
          telefone: telefone || "Não informado",
          vencimento: vencimentoStr,
          valor: Number(m.valor),
          diasDiferenca: diffEmDias,
          jaAvisado: !!m.ultimo_aviso_enviado,
          dataAviso: m.ultimo_aviso_enviado
        })
      }
    })

    setAlertas(novosGrupos)
    setLoading(false)
  }

  async function enviarWhatsApp(item: AlertaItem) {
    if (item.telefone === "Não informado") return alert("Sem WhatsApp cadastrado.")
    
    let numeroLimpo = item.telefone.replace(/\D/g, "")
    if (!numeroLimpo.startsWith("55")) numeroLimpo = "55" + numeroLimpo

    const dataFormatada = new Date(item.vencimento + "T12:00:00").toLocaleDateString('pt-BR')
    const valorFormatado = item.valor.toFixed(2).replace('.', ',')
    
    const nome = item.aluno_menor && item.responsavel_nome ? item.responsavel_nome : item.aluno_nome
    const alunoTxt = item.aluno_menor ? `do(a) aluno(a) ${item.aluno_nome}` : `sua`
    
    let mensagem = ""

    if (item.diasDiferenca === 5) {
      mensagem = `Olá, ${nome}, tudo bem? 🥋\n\nPassando para lembrar que a mensalidade ${alunoTxt} de R$ ${valorFormatado} vence no dia ${dataFormatada} (daqui a 5 dias)!\n\nQualquer dúvida, estamos à disposição!`
    } else if (item.diasDiferenca === 2) {
      mensagem = `Olá, ${nome}! Tudo bem? 😊\n\nFaltam 2 dias (dia ${dataFormatada}) para o vencimento da mensalidade ${alunoTxt} de R$ ${valorFormatado}.\n\nAgradecemos a atenção!`
    } else if (item.diasDiferenca === 0) {
      mensagem = `Olá, ${nome}! Lembrete: a mensalidade ${alunoTxt} de R$ ${valorFormatado} vence hoje, ${dataFormatada}! 🥋\n\nPedimos que realize o pagamento. Obrigado!`
    } else {
      mensagem = `Olá, ${nome}! Tudo bem?\n\nIdentificamos que a mensalidade ${alunoTxt} de R$ ${valorFormatado} do CT Okinawa está em aberto desde o dia ${dataFormatada} (${Math.abs(item.diasDiferenca)} dias de atraso).\n\nPedimos que regularize o quanto antes. Obrigado!`
    }

    window.open(`https://wa.me/${numeroLimpo}?text=${encodeURIComponent(mensagem)}`, "_blank")

    await supabase.from("mensalidades").update({ ultimo_aviso_enviado: new Date().toISOString() }).eq("id", item.id)
    carregarAlertas()
  }

  const totalPendencias = Object.values(alertas).reduce((acc, curr) => acc + curr.length, 0)

  return (
    <div className="max-w-5xl mx-auto p-6 bg-white rounded-xl shadow">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><AlertTriangle className="text-red-600" /> Central de Alertas</h1>
          <p className="text-gray-500 mt-1">Mensalidades atrasadas ou a vencer nos próximos 5 dias. Total: <b>{totalPendencias}</b>.</p>
        </div>
        <button onClick={carregarAlertas} className="bg-gray-100 p-2 rounded hover:bg-gray-200 transition">
          <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
        </button>
      </div>
      
      {loading && <p className="text-center py-10">Buscando alertas...</p>}

      {!loading && Object.entries(alertas).map(([titulo, itens]) => {
        if (itens.length === 0) return null;
        return (
          <div key={titulo} className="mb-8">
            <h2 className="text-lg font-bold border-b pb-2 mb-3">{titulo} ({itens.length})</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {itens.map((item) => (
                <div key={item.id} className={`p-4 rounded-xl border shadow-sm flex flex-col justify-between ${
                  titulo.includes("Bloqueio") ? "bg-red-50 border-red-300" : 
                  titulo.includes("Atrasado") ? "bg-orange-50 border-orange-300" : "bg-white border-gray-200"
                }`}>
                  <div>
                    <p className="font-bold text-gray-800 text-lg">{item.aluno_nome}</p>
                    {item.aluno_menor && item.responsavel_nome && <p className="text-xs text-gray-500 font-medium">Resp: {item.responsavel_nome}</p>}
                    <p className="text-sm text-gray-600 mt-1">Vencimento: {new Date(item.vencimento + "T12:00:00").toLocaleDateString()}</p>
                    <p className="text-sm font-semibold text-gray-700">Valor: R$ {item.valor.toFixed(2)}</p>
                    {item.jaAvisado && (
                      <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-100 w-fit px-2 py-1 rounded">
                        <CheckCircle size={12} /> Avisado: {new Date(item.dataAviso!).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                  <button onClick={() => enviarWhatsApp(item)} className={`mt-4 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition ${item.jaAvisado ? "bg-gray-500 hover:bg-gray-600" : "bg-green-600 hover:bg-green-700"}`}>
                    <MessageCircle size={18} /> {item.jaAvisado ? "Reenviar WhatsApp" : "Enviar WhatsApp"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )
      })}
      
      {!loading && totalPendencias === 0 && <p className="text-center text-gray-500 py-10">Nenhuma mensalidade vencendo nos próximos dias. 🎉</p>}
    </div>
  )
}