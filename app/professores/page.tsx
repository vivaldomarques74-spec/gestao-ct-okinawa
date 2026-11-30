"use client"

import { useEffect, useState } from "react"
import { supabase } from "../../lib/supabase"
import AdminGuard from "../../components/AdminGuard"
import { FileText } from "lucide-react"
import jsPDF from "jspdf"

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
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  // Estado do formulário unificado
  const [form, setForm] = useState({
    nome_completo: "", cpf: "", endereco: "", modalidade: "",
    telefone: "", pix: "", codigo_acesso: "", situacao: "ativo", observacao: "",
    isProfessor: true, comissaoProfessor: "40",
    isParceiro: false, percentualParceiro: "100"
  })

  useEffect(() => { carregarProfissionais() }, [])

  async function carregarProfissionais() {
    setLoading(true)
    // Busca na nova tabela e traz os vínculos
    const { data, error } = await supabase
      .from("profissionais")
      .select(`*, vinculos_profissional (*)`)
      .order("nome_completo")
      
    if (error) console.error(error)
    else setProfissionais(data || [])
    setLoading(false)
  }

  function gerarCodigoAcesso() {
    const codigo = Math.floor(1000 + Math.random() * 9000).toString()
    setForm(prev => ({ ...prev, codigo_acesso: codigo }))
  }

  async function salvarProfissional() {
    if (!form.nome_completo.trim()) return alert("Informe o nome do profissional")
    if (!form.isProfessor && !form.isParceiro) return alert("Selecione pelo menos um vínculo (Professor ou Parceiro).")

    const comissaoNum = parseFloat(form.comissaoProfessor) || 0
    const parcNum = parseFloat(form.percentualParceiro) || 0

    if (form.isProfessor && (comissaoNum < 0 || comissaoNum > 100)) return alert("A comissão do professor deve ser entre 0 e 100.")
    if (form.isParceiro && (parcNum < 0 || parcNum > 100)) return alert("O percentual do parceiro deve ser entre 0 e 100.")

    const payload = {
      nome_completo: form.nome_completo.trim(), 
      cpf: form.cpf || null, 
      endereco: form.endereco || null,
      modalidade: form.modalidade || null, 
      telefone: form.telefone || null, 
      pix: form.pix || null,
      codigo_acesso: form.codigo_acesso || null, 
      situacao: form.situacao, 
      observacao: form.observacao || null,
    }

    setSalvando(true)
    let profissionalId = editandoId

    // 1. Salva os dados básicos
    if (editandoId) {
      await supabase.from("profissionais").update(payload).eq("id", editandoId)
    } else {
      if (!payload.codigo_acesso) payload.codigo_acesso = Math.floor(1000 + Math.random() * 9000).toString()
      const { data, error } = await supabase.from("profissionais").insert([payload]).select().single()
      if (error) {
        alert("Erro ao salvar: " + error.message)
        setSalvando(false)
        return
      }
      profissionalId = data.id
    }

    // 2. Atualiza os Vínculos (apaga os antigos e recria com base nos checkboxes)
    if (profissionalId) {
      await supabase.from("vinculos_profissional").delete().eq("profissional_id", profissionalId)
      
      const novosVinculos = []
      if (form.isProfessor) {
        novosVinculos.push({ profissional_id: profissionalId, tipo_vinculo: "PROFESSOR", percentual_professor: comissaoNum, modelo_remuneracao_professor: "percentual" })
      }
      if (form.isParceiro) {
        novosVinculos.push({ profissional_id: profissionalId, tipo_vinculo: "PARCEIRO", percentual_parceiro: parcNum })
      }
      
      if (novosVinculos.length > 0) {
        await supabase.from("vinculos_profissional").insert(novosVinculos)
      }
    }

    alert(editandoId ? "Profissional atualizado!" : "Profissional cadastrado!")
    resetForm()
    carregarProfissionais()
    setSalvando(false)
  }

  function editarProfissional(prof: Profissional) {
    setEditandoId(prof.id)
    const vProf = prof.vinculos_profissional?.find(v => v.tipo_vinculo === "PROFESSOR")
    const vParc = prof.vinculos_profissional?.find(v => v.tipo_vinculo === "PARCEIRO")

    setForm({
      nome_completo: prof.nome_completo, 
      cpf: prof.cpf || "", 
      endereco: prof.endereco || "", 
      modalidade: prof.modalidade || "",
      telefone: prof.telefone || "", 
      pix: prof.pix || "", 
      codigo_acesso: prof.codigo_acesso || "", 
      situacao: prof.situacao, 
      observacao: prof.observacao || "",
      isProfessor: !!vProf,
      comissaoProfessor: vProf?.percentual_professor?.toString() || "40",
      isParceiro: !!vParc,
      percentualParceiro: vParc?.percentual_parceiro?.toString() || "100"
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function excluirProfissional(id: string) {
    if (!confirm("Excluir profissional? Todas as turmas e alunos vinculados perderão a referência.")) return
    const { error } = await supabase.from("profissionais").delete().eq("id", id)
    if (error) alert("Erro: " + error.message)
    else { alert("Profissional excluído"); if (editandoId === id) resetForm(); carregarProfissionais() }
  }

  async function alternarStatus(prof: Profissional) {
    const novoStatus = prof.situacao === "ativo" ? "inativo" : "ativo"
    await supabase.from("profissionais").update({ situacao: novoStatus }).eq("id", prof.id)
    carregarProfissionais()
  }

  function resetForm() {
    setEditandoId(null)
    setForm({ 
      nome_completo: "", cpf: "", endereco: "", modalidade: "", telefone: "", 
      pix: "", codigo_acesso: "", situacao: "ativo", observacao: "",
      isProfessor: true, comissaoProfessor: "40", isParceiro: false, percentualParceiro: "100"
    })
  }

  function copiarCodigo(codigo: string) {
    navigator.clipboard.writeText(codigo)
    alert("Código copiado! Use para acessar a presença.")
  }

  function gerarContratoManualPDF(prof: Profissional) {
    const doc = new jsPDF()
    let y = 20
    const margem = 15
    const larguraTexto = 170

    const adicionarTexto = (texto: string, isTitulo = false, isNegrito = false) => {
      doc.setFontSize(isTitulo ? 12 : 10)
      doc.setFont("helvetica", isNegrito || isTitulo ? "bold" : "normal")
      const linhas = doc.splitTextToSize(texto, larguraTexto)
      
      for (let i = 0; i < linhas.length; i++) {
        if (y > 270) { doc.addPage(); y = 20 }
        doc.text(linhas[i], margem, y)
        y += 6
      }
      y += 4 
    }

    const comissao = prof.vinculos_profissional?.find(v => v.tipo_vinculo === "PROFESSOR")?.percentual_professor || 0

    doc.setFontSize(14)
    doc.setFont("helvetica", "bold")
    doc.text("CONTRATO DE PRESTAÇÃO DE SERVIÇOS AUTÔNOMOS", 105, y, { align: "center" })
    y += 15

    adicionarTexto("CONTRATANTE: CENTRO DE TREINAMENTO OKINAWA – CT OKINAWA, pessoa jurídica de direito privado, com sede à R. Pres. Médici, 278 - Águas Claras, Salvador - BA, 41311-050, neste ato representada por seu responsável legal Arliton Almeida de Jesus.", false, true)
    adicionarTexto(`CONTRATADO(A): ${prof.nome_completo}, inscrito(a) no CPF nº ${prof.cpf || '---'}, residente e domiciliado(a) à ${prof.endereco || '---'}.`, false, true)

    adicionarTexto("CLÁUSULA 1 – DO OBJETO", true)
    adicionarTexto(`O presente contrato tem por objeto a prestação de serviços profissionais autônomos pelo(a) CONTRATADO(A), consistentes na ministração de aulas da modalidade ${prof.modalidade || '[MODALIDADE]'}, nas dependências da CONTRATANTE, bem como outras atividades correlatas necessárias ao bom funcionamento das turmas.`)
    
    adicionarTexto("CLÁUSULA 2 – DA NATUREZA JURÍDICA", true)
    adicionarTexto("O presente contrato possui natureza estritamente civil, não gerando, em hipótese alguma, vínculo empregatício entre as partes. Não há subordinação jurídica, controle de jornada típico, exclusividade obrigatória ou qualquer outro elemento caracterizador de relação de emprego.")

    adicionarTexto("CLÁUSULA 3 – DO PERÍODO DE EXPERIÊNCIA E ADAPTAÇÃO", true)
    adicionarTexto(`Fica estabelecido um período inicial de 02 (dois) meses, a título de experiência e adaptação. Durante este período, o(a) CONTRATADO(A) fará jus ao recebimento de ${comissao}% (${comissao} por cento) do valor bruto arrecadado com os alunos da modalidade sob sua responsabilidade.`)

    adicionarTexto("CLÁUSULA 4 – DA REMUNERAÇÃO POR PRODUTIVIDADE", true)
    adicionarTexto(`A remuneração será variável, conforme o número de alunos ativos na modalidade. Acordado entre as partes a comissão de ${comissao}% sobre os valores recebidos.`)
    adicionarTexto("§1º O cálculo será realizado com base no valor efetivamente recebido dos alunos (Valor Base).")
    adicionarTexto("§2º IMPORTANTE SOBRE O VALOR BASE: Fica ciente o(a) CONTRATADO(A) de que o valor base para cálculo de repasse refere-se ao valor líquido da modalidade (ex: R$ 120,00), excluindo-se eventuais taxas de operadoras de cartão de crédito. O valor geral (ex: R$ 130,00) é o valor comercial de face cobrado do aluno, sendo a diferença destinada a cobrir custos operacionais e taxas da maquininha.")
    adicionarTexto("§3º Alunos inadimplentes não serão considerados para fins de cálculo.")

    adicionarTexto("CLÁUSULA 5 – DA FORMA DE PAGAMENTO", true)
    adicionarTexto(`O pagamento será realizado até o dia 10 de cada mês, referente ao período anterior, por meio de transferência via PIX para a chave: ${prof.pix || 'A definir no ato da assinatura'}.`)

    adicionarTexto("CLÁUSULA 6 – DAS OBRIGAÇÕES DO(A) CONTRATADO(A)", true)
    adicionarTexto("I – Ministrar aulas com qualidade técnica e responsabilidade; II – Zelar pela integridade dos alunos; III – Cumprir horários estabelecidos; IV – Registrar a presença dos alunos em todas as aulas por meio do sistema definido; V – Manter conduta ética e profissional; VI – Preservar a estrutura do CT.")

    adicionarTexto("CLÁUSULA 7 – DA PROTEÇÃO COMERCIAL E NÃO CONCORRÊNCIA", true)
    adicionarTexto("É vedado ao(à) CONTRATADO(A) realizar captação ativa de alunos vinculados à CONTRATANTE para transferência a outros espaços, bem como exercer atividade concorrente direta nos mesmos dias e horários em que estiver vinculado(a) ao CT. O descumprimento ensejará multa e rescisão imediata.")

    adicionarTexto("CLÁUSULA 8 – LGPD E CONFIDENCIALIDADE", true)
    adicionarTexto("O(a) CONTRATADO(A) compromete-se a manter absoluto sigilo sobre dados pessoais de alunos, informações financeiras e estratégias comerciais, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018). É vedado compartilhar ou utilizar tais informações para fins pessoais.")

    adicionarTexto("CLÁUSULA 9 – DO USO DE IMAGEM, VOZ E IDENTIDADE", true)
    adicionarTexto("O(a) CONTRATADO(A) autoriza, de forma gratuita, irrevogável e irretratável, o uso de sua imagem, voz e nome pela CONTRATANTE para fins institucionais e promocionais, em redes sociais, materiais impressos e plataformas online, por prazo indeterminado, sem qualquer remuneração adicional.")

    adicionarTexto("CLÁUSULA 10 – DA RESCISÃO", true)
    adicionarTexto("O presente contrato poderá ser rescindido por qualquer das partes, a qualquer tempo, mediante aviso prévio mínimo de 30 (trinta) dias. Em caso de rescisão imotivada pelo CONTRATADO sem o cumprimento do aviso, será devida multa de 50% do valor médio do faturamento mensal.")

    doc.addPage()
    y = 20
    doc.setFontSize(14)
    doc.setFont("helvetica", "bold")
    doc.text("MANUAL DO PROFESSOR", 105, y, { align: "center" })
    y += 15

    adicionarTexto("1. DA POSTURA PROFISSIONAL", true)
    adicionarTexto("O professor deverá atuar com ética, responsabilidade, disciplina e comprometimento, sendo referência direta de comportamento para os alunos. Deverá manter postura compatível com o ambiente esportivo e educacional, prezando pela integridade física, moral e psicológica dos alunos, bem como pela imagem institucional do CT OKINAWA.")

    adicionarTexto("2. DA ABERTURA E ORGANIZAÇÃO DO ESPAÇO", true)
    adicionarTexto("O professor designado para abertura do CT deverá comparecer às 07:00, sendo responsável pela preparação do ambiente, incluindo limpeza, organização, verificação da estrutura, sonorização e demais ajustes necessários para o pleno funcionamento das atividades.")

    adicionarTexto("3. DA APRESENTAÇÃO PESSOAL", true)
    adicionarTexto("O professor deverá estar devidamente uniformizado, utilizando vestimenta compatível com sua modalidade. A apresentação pessoal deve refletir profissionalismo e alinhamento com a identidade do CT.")

    adicionarTexto("4. DA RESPONSABILIDADE COM AS TURMAS", true)
    adicionarTexto("O professor é integralmente responsável pela condução das aulas, organização das turmas, manutenção da disciplina e aplicação da metodologia, garantindo a segurança dos alunos durante o período de aula.")

    adicionarTexto("5. DOS LIMITES DE ATUAÇÃO", true)
    adicionarTexto("O professor não poderá: alterar valores de mensalidade; conceder descontos; comercializar produtos sem autorização; utilizar o espaço para fins próprios sem autorização.")

    adicionarTexto("6. DO REGISTRO DE PRESENÇA", true)
    adicionarTexto("O professor é responsável pelo registro da presença dos alunos em todas as aulas ministradas, por meio do sistema oficial do CT, imediatamente após ou durante a aula. A inserção de informações falsas ou a negligência no registro será considerada falta grave.")

    adicionarTexto("7. DAS FALTAS, SUBSTITUIÇÕES E REPOSIÇÕES", true)
    adicionarTexto("Toda ausência deve ser comunicada com antecedência. O professor poderá indicar um substituto, desde que alinhado com a coordenação, mantendo a responsabilidade pela aula. Na impossibilidade de substituição, a reposição é obrigatória.")

    adicionarTexto("8. DO CUIDADO COM O AMBIENTE E LGPD", true)
    adicionarTexto("O professor deverá zelar pelo espaço físico, mantendo a organização e conservação. Qualquer dano deverá ser registrado imediatamente. Além disso, deve manter sigilo absoluto sobre dados de alunos, conforme a LGPD, sendo vedado o compartilhamento de informações pessoais.")

    adicionarTexto("9. DA RESPONSABILIDADE POR ALUNOS FORA DO CT", true)
    adicionarTexto("Caso o professor, por iniciativa própria, assuma a responsabilidade de acompanhar, transportar ou prestar assistência ao aluno fora das dependências do CT, tal responsabilidade será exclusiva do professor, isentando o CT OKINAWA de qualquer ocorrência.")

    if (y > 220) { doc.addPage(); y = 20 }
    y += 20
    adicionarTexto("TERMO DE CIÊNCIA E ASSINATURA", true, true)
    adicionarTexto("Declaro que li, compreendi e estou de acordo com o presente Contrato e Manual do Professor.")
    y += 20
    doc.setLineWidth(0.5)
    doc.line(30, y, 90, y)
    doc.line(120, y, 180, y)
    y += 5
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.text("Arliton Almeida - CT OKINAWA", 30, y)
    doc.text(`${prof.nome_completo}`, 120, y)
    doc.setFont("helvetica", "normal")
    doc.text("Contratante", 30, y + 5)
    doc.text(`CPF: ${prof.cpf || '---'}`, 120, y + 5)

    doc.save(`Contrato_e_Manual_${prof.nome_completo.replace(/\s+/g, '_')}.pdf`)
  }

  return (
    <AdminGuard>
      <div className="max-w-6xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Profissionais (Professores e Parceiros)</h1>

        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">{editandoId ? "Editar Profissional" : "Novo Profissional"}</h2>
          
          <div className="grid md:grid-cols-2 gap-4">
            <input className="input" placeholder="Nome completo" value={form.nome_completo} onChange={e => setForm({ ...form, nome_completo: e.target.value })} />
            <input className="input" placeholder="CPF" value={form.cpf} onChange={e => setForm({ ...form, cpf: e.target.value })} />
            <input className="input" placeholder="Endereço Completo" value={form.endereco} onChange={e => setForm({ ...form, endereco: e.target.value })} />
            <input className="input" placeholder="Modalidade (Ex: Karatê)" value={form.modalidade} onChange={e => setForm({ ...form, modalidade: e.target.value })} />
            <input className="input" placeholder="Telefone" value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} />
            <input className="input" placeholder="Chave Pix" value={form.pix} onChange={e => setForm({ ...form, pix: e.target.value })} />
            
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-sm text-gray-500 mb-1">Código de acesso (presença)</label>
                <input className="input bg-gray-50" readOnly placeholder="Clique em gerar" value={form.codigo_acesso} />
              </div>
              <button type="button" onClick={gerarCodigoAcesso} className="bg-blue-500 text-white px-4 py-2 rounded h-[46px]">Gerar</button>
            </div>
            <select className="input" value={form.situacao} onChange={e => setForm({ ...form, situacao: e.target.value })}>
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </select>
            <textarea className="input md:col-span-2" rows={2} placeholder="Observação (opcional)" value={form.observacao} onChange={e => setForm({ ...form, observacao: e.target.value })} />
          </div>

          {/* VÍNCULOS */}
          <div className="mt-6 border-t pt-4">
            <h3 className="text-lg font-bold mb-3 text-gray-800">Configuração de Vínculos</h3>
            <div className="grid md:grid-cols-2 gap-4">
              
              <div className={`border p-4 rounded-lg transition-colors ${form.isProfessor ? 'border-blue-500 bg-blue-50/20' : 'bg-gray-50'}`}>
                <label className="flex items-center gap-2 cursor-pointer font-bold mb-2">
                  <input type="checkbox" className="w-5 h-5 text-blue-600 rounded" checked={form.isProfessor} onChange={e => setForm({ ...form, isProfessor: e.target.checked })} />
                  É Professor
                </label>
                {form.isProfessor && (
                  <div className="flex gap-2 items-center mt-2">
                    <input type="number" step="0.01" placeholder="Comissão (%)" className="input flex-1" value={form.comissaoProfessor} onChange={e => setForm({ ...form, comissaoProfessor: e.target.value })} />
                    <span className="text-gray-500 font-bold">%</span>
                  </div>
                )}
              </div>

              <div className={`border p-4 rounded-lg transition-colors ${form.isParceiro ? 'border-green-500 bg-green-50/20' : 'bg-gray-50'}`}>
                <label className="flex items-center gap-2 cursor-pointer font-bold mb-2">
                  <input type="checkbox" className="w-5 h-5 text-green-600 rounded" checked={form.isParceiro} onChange={e => setForm({ ...form, isParceiro: e.target.checked })} />
                  É Parceiro
                </label>
                {form.isParceiro && (
                  <div className="flex flex-col gap-2 mt-2">
                    <div className="flex gap-2 items-center">
                      <input type="number" step="0.01" placeholder="Percentual Parceiro (%)" className="input flex-1" value={form.percentualParceiro} onChange={e => setForm({ ...form, percentualParceiro: e.target.value })} />
                      <span className="text-gray-500 font-bold">%</span>
                    </div>
                    <span className="text-xs text-green-700 font-medium">Fica para o CT: {(100 - (parseFloat(form.percentualParceiro) || 0)).toFixed(2)}%</span>
                  </div>
                )}
              </div>

            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={salvarProfissional} disabled={salvando} className="btn">
              {salvando ? "Salvando..." : editandoId ? "Salvar Alterações" : "Cadastrar"}
            </button>
            {editandoId && <button onClick={resetForm} className="btn cinza">Cancelar</button>}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          {loading ? (
            <div className="p-6 text-center">Carregando...</div>
          ) : profissionais.length === 0 ? (
            <div className="p-6 text-center text-gray-500">Nenhum profissional cadastrado.</div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3 text-left">Nome</th>
                  <th className="p-3 text-left">Modalidade</th>
                  <th className="p-3 text-left">Vínculos Financeiros</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Ações</th>
                </tr>
              </thead>
              <tbody>
                {profissionais.map((prof) => {
                  const vProf = prof.vinculos_profissional?.find(v => v.tipo_vinculo === "PROFESSOR")
                  const vParc = prof.vinculos_profissional?.find(v => v.tipo_vinculo === "PARCEIRO")
                  
                  return (
                    <tr key={prof.id} className="border-t hover:bg-gray-50">
                      <td className="p-3 font-medium">{prof.nome_completo}</td>
                      <td className="p-3">{prof.modalidade || "-"}</td>
                      <td className="p-3">
                        <div className="flex flex-col gap-1">
                          {vProf && <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded w-fit font-semibold">Professor: {vProf.percentual_professor}%</span>}
                          {vParc && <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded w-fit font-semibold">Parceiro: {vParc.percentual_parceiro}% (CT: {100 - vParc.percentual_parceiro}%)</span>}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs ${prof.situacao === "ativo" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                          {prof.situacao === "ativo" ? "Ativo" : "Inativo"}
                        </span>
                      </td>
                      <td className="p-3 flex gap-2 flex-wrap">
                        {vProf && (
                          <button onClick={() => gerarContratoManualPDF(prof)} className="mini bg-purple-600 flex items-center gap-1">
                            <FileText size={14}/> Contrato
                          </button>
                        )}
                        <button onClick={() => editarProfissional(prof)} className="mini azul">Editar</button>
                        <button onClick={() => alternarStatus(prof)} className={`mini ${prof.situacao === "ativo" ? "bg-yellow-500" : "bg-green-500"}`}>
                          {prof.situacao === "ativo" ? "Inativar" : "Ativar"}
                        </button>
                        <button onClick={() => excluirProfissional(prof.id)} className="mini vermelho">Excluir</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        <style jsx>{`
          .input { width: 100%; padding: 12px; border: 1px solid #ccc; border-radius: 10px; outline: none; }
          .input:focus { border-color: #dc2626; ring: 2px solid #fecaca; }
          .btn { background: red; color: white; padding: 12px 18px; border-radius: 10px; font-weight: bold; transition: 0.2s; }
          .btn:hover { background: #cc0000; }
          .btn.cinza { background: #666; }
          .btn.cinza:hover { background: #555; }
          .mini { color: white; padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: bold; }
          .azul { background: #2563eb; }
          .azul:hover { background: #1d4ed8; }
          .vermelho { background: #dc2626; }
          .vermelho:hover { background: #b91c1c; }
        `}</style>
      </div>
    </AdminGuard>
  )
}