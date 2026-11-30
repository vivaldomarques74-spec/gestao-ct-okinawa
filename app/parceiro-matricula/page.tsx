"use client"

import { useState, useEffect } from "react"
import { supabase } from "../../lib/supabase"
import { Users, UserPlus, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"

export default function MatriculaParceiro() {
  const router = useRouter()
  const [parceiros, setParceiros] = useState<any[]>([])
  const [modalidades, setModalidades] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  
  // Estado do formulário
  const [form, setForm] = useState({
    nome: "", cpf: "", whatsapp: "", email: "",
    parceiro_id: "", modalidade_id: "", valor_mensalidade: ""
  })

  useEffect(() => {
    carregarDados()
  }, [])

  async function carregarDados() {
    // Busca as modalidades ativas
    const { data: mods } = await supabase.from("modalidades").select("*").eq("status", "ativo")
    setModalidades(mods || [])

    // Busca os profissionais que são parceiros ativos
    const { data: parcs } = await supabase
      .from("profissionais")
      .select(`id, nome_completo, vinculos_profissional!inner (*)`)
      .eq("vinculos_profissional.tipo_vinculo", "PARCEIRO")
      .eq("vinculos_profissional.ativo", true)
    
    setParceiros(parcs || [])
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nome || !form.parceiro_id || !form.modalidade_id) return alert("Preencha Nome, Parceiro e Modalidade.")

    setLoading(true)

    // 1. Cria o aluno atrelado à carteira do parceiro
    const { data: novoAluno, error } = await supabase.from("alunos").insert([{
      nome: form.nome.trim(),
      cpf: form.cpf || null,
      whatsapp: form.whatsapp || null,
      email: form.email || null,
      origem_carteira: "PARCEIRO",
      parceiro_id: form.parceiro_id,
      status: "ativo"
    }]).select().single()

    if (error) {
      alert("Erro ao cadastrar aluno: " + error.message)
      setLoading(false)
      return
    }

    // 2. Opcional: Gerar a primeira mensalidade para esse aluno (para constar no histórico administrativo)
    // Aqui geramos a mensalidade para o mês que vem
    const hoje = new Date()
    const proxMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate())
    
    if (form.valor_mensalidade) {
      await supabase.from("mensalidades").insert([{
        aluno_id: novoAluno.id,
        vencimento: proxMes.toLocaleDateString('en-CA'),
        valor: Number(form.valor_mensalidade),
        status: "pendente",
        is_administrativa: true, // A flag que criamos! (Não vai pro caixa do CT)
        mes_referente: proxMes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
      }])
    }

    alert("Aluno de parceiro cadastrado com sucesso!")
    setForm({ nome: "", cpf: "", whatsapp: "", email: "", parceiro_id: "", modalidade_id: "", valor_mensalidade: "" })
    setLoading(false)
  }

  // Calcula quanto fica para o CT e quanto fica pro parceiro baseado na seleção
  const parceiroSelecionado = parceiros.find(p => p.id === form.parceiro_id)
  const percentualParceiro = parceiroSelecionado?.vinculos_profissional?.[0]?.percentual_parceiro || 0
  const percentualCt = 100 - percentualParceiro
  const valorRepasse = (Number(form.valor_mensalidade) * percentualParceiro) / 100
  const valorCt = (Number(form.valor_mensalidade) * percentualCt) / 100

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-xl shadow">
      <div className="flex items-center gap-3 mb-6 border-b pb-4">
        <button onClick={() => router.push("/dashboard")} className="p-2 hover:bg-gray-100 rounded-full text-gray-600">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold">Cadastrar Aluno de Parceiro</h1>
          <p className="text-sm text-gray-500">Use esta tela apenas para alunos da carteira de parceiros.</p>
        </div>
      </div>

      <form onSubmit={salvar} className="space-y-6">
        
        {/* Dados do Parceiro e Aluno */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-1">Parceiro Responsável *</label>
            <select required className="w-full p-2 border rounded" value={form.parceiro_id} onChange={e => setForm({...form, parceiro_id: e.target.value})}>
              <option value="">Selecione o parceiro...</option>
              {parceiros.map(p => (
                <option key={p.id} value={p.id}>{p.nome_completo}</option>
              ))}
            </select>
            {form.parceiro_id && (
              <p className="text-xs text-green-700 mt-1 font-medium bg-green-50 p-2 rounded inline-block">
                Regra: Parceiro {percentualParceiro}% | CT {percentualCt}%
              </p>
            )}
          </div>

          <div className="md:col-span-2 border-t pt-4 mt-2">
            <h3 className="font-bold text-gray-700 mb-3">Dados do Aluno</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <input required className="w-full p-2 border rounded" placeholder="Nome Completo *" value={form.nome} onChange={e => setForm({...form, nome: e.target.value})} />
              <input className="w-full p-2 border rounded" placeholder="CPF" value={form.cpf} onChange={e => setForm({...form, cpf: e.target.value})} />
              <input className="w-full p-2 border rounded" placeholder="WhatsApp" value={form.whatsapp} onChange={e => setForm({...form, whatsapp: e.target.value})} />
              <input type="email" className="w-full p-2 border rounded" placeholder="E-mail" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
          </div>

          <div className="md:col-span-2 border-t pt-4 mt-2">
            <h3 className="font-bold text-gray-700 mb-3">Configuração Financeira</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Modalidade</label>
                <select required className="w-full p-2 border rounded" value={form.modalidade_id} onChange={e => setForm({...form, modalidade_id: e.target.value})}>
                  <option value="">Selecione...</option>
                  {modalidades.map(m => <option key={m.id} value={m.id}>{m.nome} - R$ {m.valor_geral}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Valor da Mensalidade (R$)</label>
                <input type="number" step="0.01" className="w-full p-2 border rounded" placeholder="Ex: 120.00" value={form.valor_mensalidade} onChange={e => setForm({...form, valor_mensalidade: e.target.value})} />
              </div>
            </div>
          </div>
        </div>

        {form.valor_mensalidade && form.parceiro_id && (
          <div className="bg-gray-50 border p-4 rounded-lg flex gap-6 justify-center">
            <div className="text-center">
              <p className="text-xs text-gray-500 uppercase font-bold">Total Recebido</p>
              <p className="text-lg font-bold text-gray-800">R$ {Number(form.valor_mensalidade).toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 uppercase font-bold">Fica p/ Parceiro ({percentualParceiro}%)</p>
              <p className="text-lg font-bold text-green-600">R$ {valorRepasse.toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 uppercase font-bold">Fica p/ CT ({percentualCt}%)</p>
              <p className="text-lg font-bold text-blue-600">R$ {valorCt.toFixed(2)}</p>
            </div>
          </div>
        )}

        <button type="submit" disabled={loading} className="w-full bg-red-600 text-white p-3 rounded font-bold hover:bg-red-700 disabled:opacity-50">
          {loading ? "Cadastrando..." : "Concluir Cadastro"}
        </button>
      </form>
    </div>
  )
}