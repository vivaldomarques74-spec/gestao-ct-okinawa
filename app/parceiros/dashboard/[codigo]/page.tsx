"use client"

import { useEffect, useState } from "react"
import { supabase } from "../../../../lib/supabase"
import { useParams } from "next/navigation"
import { Users, DollarSign, Package, TrendingUp, RefreshCw } from "lucide-react"

type Produto = { id: string; nome: string; preco: number; estoque: number; status: string }
type Venda = { id: string; data: string; valor: number; forma_pagamento: string; produto_nome: string }
type Aluno = { id: string; nome: string; status: string; numero_matricula: string }
type Repasse = { id: string; valor_repasse: number; status: string; data_repasse: string | null; mensalidades: any }

export default function ParceiroDashboard() {
  const { codigo } = useParams()
  const [parceiro, setParceiro] = useState<any>(null)
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [vendas, setVendas] = useState<Venda[]>([])
  const [alunos, setAlunos] = useState<Aluno[]>([])
  const [repasses, setRepasses] = useState<Repasse[]>([])
  
  const [loading, setLoading] = useState(true)
  const [totalVendas, setTotalVendas] = useState(0)
  const [totalDinheiro, setTotalDinheiro] = useState(0)
  const [totalPix, setTotalPix] = useState(0)
  const [totalCartao, setTotalCartao] = useState(0)
  const [totalRepassePendente, setTotalRepassePendente] = useState(0)
  const [totalRepassePago, setTotalRepassePago] = useState(0)
  const [periodo, setPeriodo] = useState("mes")

  useEffect(() => {
    if (codigo) carregarParceiro()
  }, [codigo])

  useEffect(() => {
    if (parceiro) {
      if (parceiro.tipo_parceiro === 'empresa') {
        carregarProdutos()
        carregarVendas()
      }
      if (parceiro.tipo_parceiro === 'instrutor') {
        carregarAlunosERepasses()
      }
    }
  }, [parceiro, periodo])

  async function carregarParceiro() {
    // Tenta buscar como Empresa (tabela parceiros)
    let { data: pEmpresa } = await supabase
      .from("parceiros")
      .select("*")
      .eq("codigo_acesso", codigo)
      .maybeSingle()

    if (pEmpresa) {
      setParceiro({ ...pEmpresa, tipo_parceiro: 'empresa' })
      setLoading(false)
      return
    }

    // Se não achar, busca como Instrutor/Professor (tabela profissionais)
    let { data: pInstrutor } = await supabase
      .from("profissionais")
      .select("*, vinculos_profissional!inner(*)")
      .eq("codigo_acesso", codigo)
      .eq("vinculos_profissional.tipo_vinculo", "PARCEIRO")
      .maybeSingle()

    if (pInstrutor) {
      setParceiro({ 
        ...pInstrutor, 
        tipo_parceiro: 'instrutor',
        nome: pInstrutor.nome_completo 
      })
      setLoading(false)
      return
    }

    setLoading(false)
  }

  async function carregarProdutos() {
    const { data } = await supabase.from("produtos").select("*").eq("parceiro_id", parceiro.id).order("nome")
    setProdutos(data || [])
  }

  async function carregarVendas() {
    let query = supabase
      .from("caixa")
      .select("*, produtos(nome)")
      .eq("tipo", "venda")
      .eq("parceiro_id", parceiro.id)
      .eq("cancelado", false)

    const agora = new Date()
    if (periodo === "mes") query = query.gte("data", new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString())
    else if (periodo === "ano") query = query.gte("data", new Date(agora.getFullYear(), 0, 1).toISOString())

    const { data } = await query.order("data", { ascending: false })
    const vendasList = (data || []).map(v => ({
      id: v.id, data: v.data, valor: Number(v.valor), forma_pagamento: v.forma_pagamento, produto_nome: v.produtos?.nome || "Produto"
    }))
    setVendas(vendasList)

    let total = 0, din = 0, pix = 0, cart = 0
    vendasList.forEach(v => {
      total += v.valor
      if (v.forma_pagamento === "Dinheiro") din += v.valor
      else if (v.forma_pagamento === "Pix") pix += v.valor
      else if (v.forma_pagamento === "Cartão") cart += v.valor
    })
    setTotalVendas(total); setTotalDinheiro(din); setTotalPix(pix); setTotalCartao(cart)
  }

  async function carregarAlunosERepasses() {
    const { data: alunosData } = await supabase.from("alunos").select("id, nome, status, numero_matricula").eq("parceiro_id", parceiro.id).order("nome")
    setAlunos(alunosData || [])

    const { data: repassesData } = await supabase
      .from("repasses_parceiro")
      .select(`
        id, valor_repasse, status, data_repasse,
        mensalidades (vencimento, alunos(nome))
      `)
      .eq("parceiro_id", parceiro.id)
      .order("created_at", { ascending: false })
    
    const lista = repassesData || []
    setRepasses(lista)

    const pendente = lista.filter(r => r.status === 'pendente').reduce((acc, r) => acc + Number(r.valor_repasse), 0)
    const pago = lista.filter(r => r.status === 'pago').reduce((acc, r) => acc + Number(r.valor_repasse), 0)
    setTotalRepassePendente(pendente)
    setTotalRepassePago(pago)
  }

  if (loading) return <div className="p-10 text-center flex flex-col items-center"><RefreshCw className="animate-spin text-red-600 mb-2"/> Carregando painel...</div>
  if (!parceiro) return <div className="p-10 text-center text-red-600 font-bold">Link inválido ou parceiro inativo. Entre em contato com o CT.</div>

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border-l-4 border-red-600">
        <h1 className="text-2xl font-bold text-red-600">CT OKINAWA</h1>
        <h2 className="text-xl font-semibold text-gray-800 mt-1">Painel do Parceiro: {parceiro.nome}</h2>
        <p className="text-sm text-gray-500">Código de Acesso: <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">{parceiro.codigo_acesso}</span></p>
      </div>

      {/* ========== SEÇÃO INSTRUTOR (REPASSES) ========== */}
      {parceiro.tipo_parceiro === 'instrutor' && (
        <div className="mb-10">
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl shadow-sm border-t-4 border-blue-500">
              <p className="text-gray-500 text-xs font-bold uppercase flex items-center gap-2"><Users size={16}/> Alunos na Carteira</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{alunos.length}</p>
            </div>
            <div className="bg-white p-5 rounded-xl shadow-sm border-t-4 border-red-500">
              <p className="text-gray-500 text-xs font-bold uppercase flex items-center gap-2"><DollarSign size={16}/> Repasses Pendentes</p>
              <p className="text-3xl font-bold text-red-600 mt-2">R$ {totalRepassePendente.toFixed(2)}</p>
            </div>
            <div className="bg-white p-5 rounded-xl shadow-sm border-t-4 border-green-500">
              <p className="text-gray-500 text-xs font-bold uppercase flex items-center gap-2"><TrendingUp size={16}/> Repasses Recebidos</p>
              <p className="text-3xl font-bold text-green-600 mt-2">R$ {totalRepassePago.toFixed(2)}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Lista de Alunos */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <h3 className="font-bold text-gray-800 p-4 border-b bg-gray-50">Meus Alunos</h3>
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white text-gray-500 border-b">
                    <tr><th className="p-3">Matrícula</th><th className="p-3">Nome</th><th className="p-3">Status</th></tr>
                  </thead>
                  <tbody>
                    {alunos.length === 0 ? (
                      <tr><td colSpan={3} className="p-4 text-center text-gray-500">Nenhum aluno cadastrado ainda.</td></tr>
                    ) : (
                      alunos.map(a => (
                        <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="p-3 font-mono text-xs">{a.numero_matricula || '---'}</td>
                          <td className="p-3 font-medium">{a.nome}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${a.status === 'ativo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {a.status.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Lista de Repasses */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <h3 className="font-bold text-gray-800 p-4 border-b bg-gray-50">Histórico de Repasses</h3>
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white text-gray-500 border-b">
                    <tr><th className="p-3">Aluno</th><th className="p-3">Referência</th><th className="p-3">Valor</th><th className="p-3">Status</th></tr>
                  </thead>
                  <tbody>
                    {repasses.length === 0 ? (
                      <tr><td colSpan={4} className="p-4 text-center text-gray-500">Nenhum repasse gerado ainda.</td></tr>
                    ) : (
                      repasses.map(r => (
                        <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="p-3 font-medium">{r.mensalidades?.alunos?.nome || '---'}</td>
                          <td className="p-3 text-gray-600">{new Date(r.mensalidades?.vencimento + "T12:00:00").toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}</td>
                          <td className="p-3 font-bold text-green-700">R$ {Number(r.valor_repasse).toFixed(2)}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${r.status === 'pago' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                              {r.status.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========== SEÇÃO EMPRESA (VENDAS) ========== */}
      {parceiro.tipo_parceiro === 'empresa' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-xl shadow-sm border-t-4 border-gray-800">
              <p className="text-gray-500 text-xs font-bold uppercase">Total Vendas</p>
              <p className="text-xl md:text-2xl font-bold text-gray-800 mt-1">R$ {totalVendas.toFixed(2)}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow-sm border-t-4 border-green-500">
              <p className="text-gray-500 text-xs font-bold uppercase">Dinheiro</p>
              <p className="text-xl md:text-2xl font-bold text-green-600 mt-1">R$ {totalDinheiro.toFixed(2)}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow-sm border-t-4 border-blue-500">
              <p className="text-gray-500 text-xs font-bold uppercase">Pix</p>
              <p className="text-xl md:text-2xl font-bold text-blue-600 mt-1">R$ {totalPix.toFixed(2)}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow-sm border-t-4 border-purple-500">
              <p className="text-gray-500 text-xs font-bold uppercase">Cartão</p>
              <p className="text-xl md:text-2xl font-bold text-purple-600 mt-1">R$ {totalCartao.toFixed(2)}</p>
            </div>
          </div>

          <div className="flex gap-2 mb-6 bg-white p-2 rounded-xl shadow-sm w-fit">
            <button className={`px-4 py-2 rounded-lg text-sm font-bold transition ${periodo === "mes" ? "bg-red-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`} onClick={() => setPeriodo("mes")}>Mês atual</button>
            <button className={`px-4 py-2 rounded-lg text-sm font-bold transition ${periodo === "ano" ? "bg-red-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`} onClick={() => setPeriodo("ano")}>Ano atual</button>
            <button className={`px-4 py-2 rounded-lg text-sm font-bold transition ${periodo === "todo" ? "bg-red-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`} onClick={() => setPeriodo("todo")}>Todo período</button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <h3 className="font-bold text-gray-800 p-4 border-b bg-gray-50 flex items-center gap-2"><Package size={18}/> Meus Produtos</h3>
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white text-gray-500 border-b">
                    <tr><th className="p-3">Produto</th><th className="p-3">Preço</th><th className="p-3">Estoque</th></tr>
                  </thead>
                  <tbody>
                    {produtos.map(p => (
                      <tr key={p.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="p-3 font-medium">{p.nome}</td>
                        <td className="p-3">R$ {p.preco.toFixed(2)}</td>
                        <td className="p-3">{p.estoque} un</td>
                      </tr>
                    ))}
                    {produtos.length === 0 && <tr><td colSpan={3} className="p-4 text-center text-gray-500">Nenhum produto cadastrado.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <h3 className="font-bold text-gray-800 p-4 border-b bg-gray-50 flex items-center gap-2"><TrendingUp size={18}/> Últimas Vendas</h3>
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white text-gray-500 border-b">
                    <tr><th className="p-3">Data</th><th className="p-3">Produto</th><th className="p-3">Valor</th><th className="p-3">Pagto</th></tr>
                  </thead>
                  <tbody>
                    {vendas.slice(0, 30).map(v => (
                      <tr key={v.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="p-3 text-gray-600">{new Date(v.data).toLocaleDateString()}</td>
                        <td className="p-3 font-medium">{v.produto_nome}</td>
                        <td className="p-3">R$ {v.valor.toFixed(2)}</td>
                        <td className="p-3"><span className="bg-gray-100 px-2 py-0.5 rounded text-xs">{v.forma_pagamento}</span></td>
                      </tr>
                    ))}
                    {vendas.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-gray-500">Nenhuma venda no período.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}