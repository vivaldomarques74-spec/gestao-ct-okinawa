
"use client"

import { useEffect, useState } from "react"
import AdminGuard from "../../components/AdminGuard"
import { RefreshCw, AlertCircle } from "lucide-react"

type Profissional = {
  id: string
  nome_completo: string
  cpf: string
  endereco: string
  modalidade: string
  telefone: string
  pix: string
  codigo_acesso: string
  situacao: string
  observacao: string
  created_at?: string
  vinculos_profissional?: any[]
}

export default function ProfissionaisPage() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)

  const [form, setForm] = useState({
    nome_completo: "",
    cpf: "",
    endereco: "",
    modalidade: "",
    telefone: "",
    pix: "",
    codigo_acesso: "",
    situacao: "ativo",
    observacao: "",
    isProfessor: true,
    comissaoProfessor: "40",
    isParceiro: false,
    percentualParceiro: "100"
  })

  useEffect(() => {
    carregarProfissionais()
  }, [])

  async function carregarProfissionais() {
    setLoading(true)
    setErro(null)

    try {
      const resposta = await fetch("/api/admin?dados=profissionais", {
        credentials: "include",
        cache: "no-store"
      })
      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(resultado.error || "Erro ao carregar profissionais.")
      }

      setProfissionais(resultado)
    } catch (error: any) {
      setErro(error.message || "Erro ao carregar profissionais.")
    } finally {
      setLoading(false)
    }
  }

  function gerarCodigoAcesso() {
    const codigo = Math.floor(1000 + Math.random() * 9000).toString()

    setForm(prev => ({
      ...prev,
      codigo_acesso: codigo
    }))
  }

  // =====================================================
  // SALVAR PROFISSIONAL - CADASTRO E EDIÇÃO
  // =====================================================

  async function salvarProfissional() {
    if (!form.nome_completo.trim()) {
      return alert("Informe o nome do profissional")
    }

    if (!form.isProfessor && !form.isParceiro) {
      return alert("Selecione pelo menos um vínculo.")
    }

    const comissaoNum = parseFloat(form.comissaoProfessor) || 0
    const parcNum = parseFloat(form.percentualParceiro) || 0

    const payload = {
      nome_completo: form.nome_completo.trim(),
      cpf: form.cpf || null,
      endereco: form.endereco || null,
      modalidade: form.modalidade || null,
      telefone: form.telefone || null,
      pix: form.pix || null,
      codigo_acesso: form.codigo_acesso ||
        Math.floor(1000 + Math.random() * 9000).toString(),
      situacao: form.situacao,
      observacao: form.observacao || null
    }

    const vinculos: any[] = []

    if (form.isProfessor) {
      vinculos.push({
        tipo_vinculo: "PROFESSOR",
        percentual_professor: comissaoNum,
        modelo_remuneracao_professor: "percentual"
      })
    }

    if (form.isParceiro) {
      vinculos.push({
        tipo_vinculo: "PARCEIRO",
        percentual_parceiro: parcNum
      })
    }

    setSalvando(true)

    try {
      const resposta = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "salvar",
          id: editandoId,
          payload,
          vinculos
        })
      })

      const resultado = await resposta.json()
      if (!resposta.ok) {
        throw new Error(resultado.error || "Erro ao salvar profissional.")
      }

      alert(
        editandoId
          ? "Profissional atualizado com sucesso!"
          : "Profissional cadastrado com sucesso!"
      )

      resetForm()
      await carregarProfissionais()
    } catch (error: any) {
      console.error("ERRO AO SALVAR PROFISSIONAL:", error)
      alert(
        "Não foi possível concluir o salvamento:\n\n" +
        (error.message || "Erro desconhecido")
      )
    } finally {
      setSalvando(false)
    }
  }

  // =====================================================
  // EDITAR PROFISSIONAL
  // =====================================================

  function editarProfissional(prof: Profissional) {
    setEditandoId(prof.id)

    const vProf = prof.vinculos_profissional?.find(
      v => v.tipo_vinculo === "PROFESSOR"
    )

    const vParc = prof.vinculos_profissional?.find(
      v => v.tipo_vinculo === "PARCEIRO"
    )

    setForm({
      nome_completo: prof.nome_completo || "",
      cpf: prof.cpf || "",
      endereco: prof.endereco || "",
      modalidade: prof.modalidade || "",
      telefone: prof.telefone || "",
      pix: prof.pix || "",
      codigo_acesso: prof.codigo_acesso || "",
      situacao: prof.situacao || "ativo",
      observacao: prof.observacao || "",

      isProfessor: !!vProf,
      comissaoProfessor:
        vProf?.percentual_professor?.toString() || "40",

      isParceiro: !!vParc,
      percentualParceiro:
        vParc?.percentual_parceiro?.toString() || "100"
    })

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    })
  }

  // =====================================================
  // EXCLUIR PROFISSIONAL
  // =====================================================

  async function excluirProfissional(id: string) {
    if (!confirm("Excluir profissional?")) return

    try {
      const resposta = await fetch(
        `/api/admin?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "include"
        }
      )
      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(resultado.error || "Erro ao excluir profissional.")
      }

      if (editandoId === id) resetForm()
      alert("Profissional excluído com sucesso!")
      await carregarProfissionais()
    } catch (error: any) {
      alert("Erro ao excluir: " + error.message)
    }
  }

  // =====================================================
  // ALTERNAR STATUS
  // =====================================================

  async function alternarStatus(prof: Profissional) {
    const novoStatus = prof.situacao === "ativo" ? "inativo" : "ativo"

    try {
      const resposta = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: prof.id, situacao: novoStatus })
      })
      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(resultado.error || "Erro ao alterar status.")
      }

      await carregarProfissionais()
    } catch (error: any) {
      alert("Erro ao alterar status: " + error.message)
    }
  }

  // =====================================================
  // LIMPAR FORMULÁRIO
  // =====================================================

  function resetForm() {
    setEditandoId(null)

    setForm({
      nome_completo: "",
      cpf: "",
      endereco: "",
      modalidade: "",
      telefone: "",
      pix: "",
      codigo_acesso: "",
      situacao: "ativo",
      observacao: "",
      isProfessor: true,
      comissaoProfessor: "40",
      isParceiro: false,
      percentualParceiro: "100"
    })
  }

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <AdminGuard>
      <div className="max-w-6xl mx-auto p-6">

        <h1 className="text-2xl font-bold mb-6">
          Profissionais
        </h1>

        {/* FORMULÁRIO */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">

          <h2 className="text-xl font-bold mb-4">
            {editandoId
              ? "Editar Profissional"
              : "Novo Profissional"}
          </h2>

          <div className="grid md:grid-cols-2 gap-4">

            <input
              className="input"
              placeholder="Nome completo"
              value={form.nome_completo}
              onChange={e =>
                setForm({
                  ...form,
                  nome_completo: e.target.value
                })
              }
            />

            <input
              className="input"
              placeholder="CPF"
              value={form.cpf}
              onChange={e =>
                setForm({
                  ...form,
                  cpf: e.target.value
                })
              }
            />

            <input
              className="input"
              placeholder="Modalidade (Ex: Karatê)"
              value={form.modalidade}
              onChange={e =>
                setForm({
                  ...form,
                  modalidade: e.target.value
                })
              }
            />

            <input
              className="input"
              placeholder="Telefone"
              value={form.telefone}
              onChange={e =>
                setForm({
                  ...form,
                  telefone: e.target.value
                })
              }
            />

            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-sm text-gray-500 mb-1">
                  Código (Presença)
                </label>

                <input
                  className="input bg-gray-50"
                  readOnly
                  placeholder="Clique em gerar"
                  value={form.codigo_acesso}
                />
              </div>

              <button
                type="button"
                onClick={gerarCodigoAcesso}
                className="bg-blue-500 text-white px-4 py-2 rounded h-11.5"
              >
                Gerar
              </button>
            </div>

            <select
              className="input"
              value={form.situacao}
              onChange={e =>
                setForm({
                  ...form,
                  situacao: e.target.value
                })
              }
            >
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </select>

          </div>

          {/* VÍNCULOS */}
          <div className="mt-6 border-t pt-4">

            <h3 className="text-lg font-bold mb-3 text-gray-800">
              Vínculos
            </h3>

            <div className="grid md:grid-cols-2 gap-4">

              {/* PROFESSOR */}
              <div
                className={`border p-4 rounded-lg ${
                  form.isProfessor
                    ? "border-blue-500 bg-blue-50/20"
                    : "bg-gray-50"
                }`}
              >

                <label className="flex items-center gap-2 cursor-pointer font-bold mb-2">
                  <input
                    type="checkbox"
                    checked={form.isProfessor}
                    onChange={e =>
                      setForm({
                        ...form,
                        isProfessor: e.target.checked
                      })
                    }
                  />

                  É Professor
                </label>

                {form.isProfessor && (
                  <div className="flex gap-2 items-center mt-2">

                    <input
                      type="number"
                      placeholder="Comissão (%)"
                      className="input flex-1"
                      value={form.comissaoProfessor}
                      onChange={e =>
                        setForm({
                          ...form,
                          comissaoProfessor: e.target.value
                        })
                      }
                    />

                    <span>%</span>

                  </div>
                )}

              </div>

              {/* PARCEIRO */}
              <div
                className={`border p-4 rounded-lg ${
                  form.isParceiro
                    ? "border-green-500 bg-green-50/20"
                    : "bg-gray-50"
                }`}
              >

                <label className="flex items-center gap-2 cursor-pointer font-bold mb-2">
                  <input
                    type="checkbox"
                    checked={form.isParceiro}
                    onChange={e =>
                      setForm({
                        ...form,
                        isParceiro: e.target.checked
                      })
                    }
                  />

                  É Parceiro
                </label>

                {form.isParceiro && (
                  <div className="flex gap-2 items-center mt-2">

                    <input
                      type="number"
                      placeholder="Percentual (%)"
                      className="input flex-1"
                      value={form.percentualParceiro}
                      onChange={e =>
                        setForm({
                          ...form,
                          percentualParceiro: e.target.value
                        })
                      }
                    />

                    <span>%</span>

                  </div>
                )}

              </div>

            </div>
          </div>

          {/* BOTÕES */}
          <div className="flex gap-3 mt-6">

            <button
              onClick={salvarProfissional}
              disabled={salvando}
              className="btn"
            >
              {salvando
                ? "Salvando..."
                : editandoId
                  ? "Salvar"
                  : "Cadastrar"}
            </button>

            {editandoId && (
              <button
                onClick={resetForm}
                className="btn cinza"
              >
                Cancelar
              </button>
            )}

          </div>
        </div>

        {/* LISTA DE PROFISSIONAIS */}
        <div className="bg-white rounded-xl shadow overflow-hidden">

          <div className="p-4 border-b flex justify-between items-center bg-gray-50">

            <h2 className="font-bold text-gray-700">
              Lista de Profissionais
            </h2>

            <button
              onClick={carregarProfissionais}
              className="text-sm bg-white border px-3 py-1 rounded hover:bg-gray-100 flex items-center gap-1"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin" : ""}
              />

              Recarregar
            </button>

          </div>

          {loading ? (

            <div className="p-6 text-center text-gray-500">
              Carregando dados...
            </div>

          ) : erro ? (

            <div className="p-6 text-center text-red-600 bg-red-50 flex flex-col items-center">

              <AlertCircle className="mb-2" size={32} />

              <p>{erro}</p>

            </div>

          ) : profissionais.length === 0 ? (

            <div className="p-6 text-center text-gray-500">
              Nenhum profissional cadastrado.
            </div>

          ) : (

            <table className="w-full">

              <thead className="bg-gray-100 border-b">

                <tr>
                  <th className="p-3 text-left">Nome</th>
                  <th className="p-3 text-left">Modalidade</th>
                  <th className="p-3 text-left">Vínculos</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Ações</th>
                </tr>

              </thead>

              <tbody>

                {profissionais.map((prof) => {

                  const vProf = prof.vinculos_profissional?.find(
                    (v: any) => v.tipo_vinculo === "PROFESSOR"
                  )

                  const vParc = prof.vinculos_profissional?.find(
                    (v: any) => v.tipo_vinculo === "PARCEIRO"
                  )

                  return (

                    <tr
                      key={prof.id}
                      className="border-b hover:bg-gray-50"
                    >

                      <td className="p-3 font-medium">
                        {prof.nome_completo}
                      </td>

                      <td className="p-3">
                        {prof.modalidade || "-"}
                      </td>

                      <td className="p-3">

                        <div className="flex flex-col gap-1">

                          {vProf && (
                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded w-fit">
                              Prof: {vProf.percentual_professor}%
                            </span>
                          )}

                          {vParc && (
                            <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded w-fit">
                              Parceiro: {vParc.percentual_parceiro}%
                            </span>
                          )}

                        </div>

                      </td>

                      <td className="p-3">

                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            prof.situacao === "ativo"
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {prof.situacao}
                        </span>

                      </td>

                      <td className="p-3 flex gap-2 flex-wrap">

                        <button
                          onClick={() => editarProfissional(prof)}
                          className="mini azul"
                        >
                          Editar
                        </button>

                        <button
                          onClick={() => alternarStatus(prof)}
                          className="mini bg-yellow-500"
                        >
                          {prof.situacao === "ativo"
                            ? "Inativar"
                            : "Ativar"}
                        </button>

                        <button
                          onClick={() => excluirProfissional(prof.id)}
                          className="mini vermelho"
                        >
                          Excluir
                        </button>

                      </td>

                    </tr>

                  )
                })}

              </tbody>

            </table>

          )}

        </div>

        <style jsx>{`
          .input {
            width: 100%;
            padding: 12px;
            border: 1px solid #ccc;
            border-radius: 10px;
            outline: none;
          }

          .btn {
            background: red;
            color: white;
            padding: 12px 18px;
            border-radius: 10px;
            font-weight: bold;
          }

          .btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .btn.cinza {
            background: #666;
          }

          .mini {
            color: white;
            padding: 6px 12px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: bold;
          }

          .azul {
            background: #2563eb;
          }

          .vermelho {
            background: #dc2626;
          }
        `}</style>

      </div>
    </AdminGuard>
  )
}
