"use client"

import { useEffect, useState } from "react"
import { supabase } from "../../lib/supabase"
import AdminGuard from "../../components/AdminGuard"
import { Copy, Link as LinkIcon, FileText } from "lucide-react"

export default function ParceirosPage() {
  const [loading, setLoading] = useState(false)
  const [lista, setLista] = useState<any[]>([])

  const vazio = {
    nome: "",
    telefone: "",
    categoria: "",
    pix: "",
    comissao: "10",
    status: "ativo",
    observacao: "",
    codigo_acesso: "",
    link_acesso: "",
  }

  const [form, setForm] = useState<any>(vazio)
  const [editandoId, setEditandoId] = useState<string | null>(null)

  useEffect(() => {
    carregar()
  }, [])

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabase.from("parceiros").select("*").order("nome")
    setLista(data || [])
    setLoading(false)
  }

  const gerarCodigo = () => {
    const prefixo = "PAR"
    const random = Math.floor(1000 + Math.random() * 9000)
    const codigo = `${prefixo}-${random}`
    const link = `/parceiros/dashboard/${codigo}`
    setForm({ ...form, codigo_acesso: codigo, link_acesso: link })
  }

  const salvar = async () => {
    if (!form.nome) {
      alert("Informe o nome")
      return
    }

    const payload = {
      nome: form.nome,
      telefone: form.telefone,
      categoria: form.categoria,
      pix: form.pix,
      comissao: Number(form.comissao || 0),
      status: form.status,
      observacao: form.observacao,
      codigo_acesso: form.codigo_acesso || null,
      link_acesso: form.link_acesso || null,
    }

    let error = null

    if (editandoId) {
      const res = await supabase.from("parceiros").update(payload).eq("id", editandoId)
      error = res.error
    } else {
      if (!form.codigo_acesso) {
        const prefixo = "PAR"
        const random = Math.floor(1000 + Math.random() * 9000)
        const codigo = `${prefixo}-${random}`
        payload.codigo_acesso = codigo
        payload.link_acesso = `/parceiros/dashboard/${codigo}`
      }
      const res = await supabase.from("parceiros").insert([payload])
      error = res.error
    }

    if (error) {
      alert("Erro: " + error.message)
      return
    }

    alert(editandoId ? "Parceiro atualizado!" : "Parceiro cadastrado!")
    setForm(vazio)
    setEditandoId(null)
    carregar()
  }

  const editar = (item: any) => {
    setForm({
      nome: item.nome || "",
      telefone: item.telefone || "",
      categoria: item.categoria || "",
      pix: item.pix || "",
      comissao: String(item.comissao || 10),
      status: item.status || "ativo",
      observacao: item.observacao || "",
      codigo_acesso: item.codigo_acesso || "",
      link_acesso: item.link_acesso || "",
    })
    setEditandoId(item.id)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const apagar = async (id: string) => {
    if (!confirm("Apagar parceiro?")) return
    await supabase.from("parceiros").delete().eq("id", id)
    carregar()
  }

  const copiarLink = (link: string) => {
    const urlCompleta = window.location.origin + link
    navigator.clipboard.writeText(urlCompleta)
    alert("Link copiado! Envie para o parceiro.")
  }

  const resumoParceiro = async (parceiro: any) => {
    const { data } = await supabase
      .from("caixa")
      .select("*")
      .eq("tipo", "venda")
      .eq("parceiro_id", parceiro.id)

    const vendas = data || []

    let bruto = 0, taxa = 0, liquido = 0, comissao = 0, repasse = 0

    vendas.forEach((v: any) => {
      const valor = Number(v.valor || 0)
      const base = Number(v.valor_base || valor)
      const taxaVenda = valor - base
      const liquidoVenda = valor - taxaVenda
      const comissaoVenda = liquidoVenda * (Number(parceiro.comissao || 0) / 100)
      const repasseVenda = liquidoVenda - comissaoVenda

      bruto += valor
      taxa += taxaVenda
      liquido += liquidoVenda
      comissao += comissaoVenda
      repasse += repasseVenda
    })

    alert(`
${parceiro.nome}

Vendas: ${vendas.length}

Bruto: R$ ${bruto.toFixed(2)}
Taxas CT: R$ ${taxa.toFixed(2)}
Líquido: R$ ${liquido.toFixed(2)}
Comissão CT (${parceiro.comissao}%): R$ ${comissao.toFixed(2)}
Repasse Parceiro: R$ ${repasse.toFixed(2)}
    `)
  }

  return (
    <AdminGuard>
      <div className="p-4 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Gestão de Parceiros (Revendas/Lojas)</h1>
          <p className="text-sm text-gray-500">Cadastre aqui empresas parceiras que vendem produtos. Para parceiros que dão aulas, use a tela de "Profissionais".</p>
        </div>

        {/* FORM */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">
            {editandoId ? "Editar Parceiro" : "Novo Parceiro"}
          </h2>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome / Razão Social</label>
              <input className="input" placeholder="Ex: Loja Okinawa" value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Telefone / CNPJ</label>
              <input className="input" placeholder="(00) 00000-0000" value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Categoria (Opcional)</label>
              <input className="input" placeholder="Ex: Distribuidor, Loja" value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chave PIX</label>
              <input className="input" placeholder="CPF, CNPJ, Email..." value={form.pix} onChange={e => setForm({ ...form, pix: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Comissão CT (%)</label>
              <input className="input" type="number" placeholder="10" value={form.comissao} onChange={e => setForm({ ...form, comissao: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Observação</label>
              <textarea className="input" rows={2} placeholder="Anotações internas..." value={form.observacao} onChange={e => setForm({ ...form, observacao: e.target.value })} />
            </div>

            {/* Código de acesso */}
            <div className="md:col-span-2 border-t pt-4 mt-2">
              <label className="block font-semibold text-gray-800 mb-2">Link de Acesso (Painel do Parceiro)</label>
              <div className="flex gap-2">
                <input className="input flex-1 bg-gray-100 text-gray-500 cursor-not-allowed" readOnly placeholder="Clique em gerar link" value={form.codigo_acesso || ""} />
                <button type="button" onClick={gerarCodigo} className="bg-blue-600 hover:bg-blue-700 text-white px-4 rounded font-medium transition">
                  {form.codigo_acesso ? "Regerar" : "Gerar Link"}
                </button>
              </div>
              {form.link_acesso && (
                <div className="mt-2 flex gap-2 items-center">
                  <input className="input flex-1 bg-blue-50 text-blue-800" readOnly value={window.location.origin + form.link_acesso} />
                  <button type="button" onClick={() => copiarLink(form.link_acesso)} className="bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded font-medium flex items-center gap-2 transition">
                    <Copy size={18}/> Copiar
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={salvar} className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-bold transition">
              {editandoId ? "Salvar Alterações" : "Cadastrar Parceiro"}
            </button>
            {editandoId && (
              <button onClick={() => { setEditandoId(null); setForm(vazio); }} className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-lg font-bold transition">
                Cancelar
              </button>
            )}
          </div>
        </div>

        {/* LISTA */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-600 text-sm border-b">
              <tr>
                <th className="p-4">Nome</th>
                <th className="p-4">Categoria</th>
                <th className="p-4">Comissão CT</th>
                <th className="p-4">Link de Acesso</th>
                <th className="p-4">Status</th>
                <th className="p-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">Carregando parceiros...</td></tr>
              ) : lista.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">Nenhum parceiro (loja) cadastrado.</td></tr>
              ) : (
                lista.map((item) => (
                  <tr key={item.id} className="border-t hover:bg-gray-50">
                    <td className="p-4 font-semibold text-gray-800">{item.nome}</td>
                    <td className="p-4 text-gray-600">{item.categoria || "-"}</td>
                    <td className="p-4 font-medium text-gray-800">{item.comissao}%</td>
                    <td className="p-4">
                      {item.codigo_acesso ? (
                        <button onClick={() => copiarLink(item.link_acesso)} className="text-blue-600 hover:text-blue-800 underline text-sm flex items-center gap-1">
                          <LinkIcon size={14}/> {item.codigo_acesso}
                        </button>
                      ) : (
                        <span className="text-gray-400 text-sm">Não gerado</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${item.status === 'ativo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 flex gap-2 flex-wrap">
                      <button onClick={() => editar(item)} className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-3 py-1 rounded text-sm font-medium transition">Editar</button>
                      <button onClick={() => resumoParceiro(item)} className="bg-green-100 text-green-700 hover:bg-green-200 px-3 py-1 rounded text-sm font-medium transition flex items-center gap-1">
                        <FileText size={14}/> Relatório
                      </button>
                      <button onClick={() => apagar(item.id)} className="bg-red-100 text-red-700 hover:bg-red-200 px-3 py-1 rounded text-sm font-medium transition">Apagar</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <style jsx>{`
          .input { width: 100%; padding: 10px 14px; border: 1px solid #d1d5db; border-radius: 8px; outline: none; transition: border 0.2s; }
          .input:focus { border-color: #dc2626; ring: 1px solid #fecaca; }
        `}</style>
      </div>
    </AdminGuard>
  )
}