"use client"

import { useEffect, useState, Suspense } from "react"
import { supabase } from "../../lib/supabase"
import { calcularDescontosMensalidade } from "../../lib/descontos"
import { calcularPagamento } from "../../lib/pagamentos"
import { useSearchParams } from "next/navigation"
import { Lock, FileText, CheckCircle } from "lucide-react"
import jsPDF from "jspdf"

function MatriculaContent() {
  const searchParams = useSearchParams()
  
  const [loading, setLoading] = useState(false)
  const [caixaAberto, setCaixaAberto] = useState<any>(null)
  const [modalidades, setModalidades] = useState<any[]>([])
  const [todasTurmas, setTodasTurmas] = useState<any[]>([])
  const [convenios, setConvenios] = useState<any[]>([])
  const [escolas, setEscolas] = useState<any[]>([])
  
  const [aluno, setAluno] = useState({
    nome: "", cpf: "", nascimento: "", whatsapp: "", email: "", endereco: "",
    menor: false,
    responsavel_nome: "", responsavel_cpf: "", responsavel_whatsapp: "", responsavel_email: "",
    problema_saude: false, saude_detalhes: "",
    usa_remedio: false, remedio_detalhes: "",
    convenio_id: "",
    escola_id: "",
  })
  
  const [itensMatricula, setItensMatricula] = useState<{ modalidadeId: string; turmaId: string }[]>([])
  const [formaPagamento, setFormaPagamento] = useState("Pix")
  const [tipoCartao, setTipoCartao] = useState("Crédito")
  const [parcelas, setParcelas] = useState("1x")
  const [codigoPagamento, setCodigoPagamento] = useState("")
  const [termoAceito, setTermoAceito] = useState(false)

  const [descTipo, setDescTipo] = useState("fixo")
  const [descValor, setDescValor] = useState("")
  const [senhaDiretor, setSenhaDiretor] = useState("")

  const [valorGeralTotal, setValorGeralTotal] = useState(0)
  const [valorFinal, setValorFinal] = useState(0)
  const [infoPagamento, setInfoPagamento] = useState({ valorParcela: 0, numParcelas: 1, taxaAplicada: 0 })

  useEffect(() => {
    const nome = searchParams.get("nome")
    const cpf = searchParams.get("cpf")
    const whatsapp = searchParams.get("whatsapp")
    const escolaId = searchParams.get("escola_id")

    if (nome || cpf || whatsapp || escolaId) {
      setAluno(prev => ({ 
        ...prev, 
        nome: nome || prev.nome, 
        cpf: cpf || prev.cpf,
        whatsapp: whatsapp || prev.whatsapp, 
        escola_id: escolaId || prev.escola_id 
      }))
    }
  }, [searchParams])

  useEffect(() => { carregarDados(); verificarCaixa() }, [])
  
  useEffect(() => { calcularValores() }, [itensMatricula, modalidades, aluno.convenio_id, aluno.escola_id, formaPagamento, tipoCartao, parcelas, descTipo, descValor])

  async function verificarCaixa() {
    const { data } = await supabase.from("caixa_turno").select("*").eq("status", "aberto").maybeSingle()
    setCaixaAberto(data)
  }

  async function carregarDados() {
    const { data: mods } = await supabase.from("modalidades").select("*").eq("status", "ativo")
    setModalidades(mods || [])
    
    const { data: turmasData } = await supabase.from("turmas").select("*") 
    setTodasTurmas(turmasData || [])
    
    const { data: conv } = await supabase.from("convenios").select("*").eq("ativo", true)
    setConvenios(conv || [])
    const { data: esc } = await supabase.from("escolas").select("*").eq("status", "ativo")
    setEscolas(esc || [])
  }

  function calcularValores() {
    let totalGeral = 0
    for (const item of itensMatricula) {
      const modalidade = modalidades.find(m => m.id === item.modalidadeId)
      if (modalidade) totalGeral += Number(modalidade.valor_geral || 0)
    }
    setValorGeralTotal(totalGeral)

    let desconto = 0
    if (aluno.convenio_id?.trim()) {
      const convenio = convenios.find(c => c.id === aluno.convenio_id)
      if (convenio) desconto += convenio.tipo === "percentual" ? totalGeral * (convenio.desconto / 100) : convenio.desconto
    }

    if (aluno.escola_id?.trim()) {
      const escola = escolas.find(e => e.id === aluno.escola_id)
      if (escola) desconto += escola.tipo_desconto === "percentual" ? totalGeral * (escola.valor_desconto / 100) : escola.valor_desconto
    }

    if (descValor) {
      if (descTipo === "percentual") desconto += totalGeral * (Number(descValor) / 100)
      else desconto += Number(descValor)
    }

    const baseComDescontos = Math.max(0, totalGeral - desconto)
    const resultado = calcularPagamento(baseComDescontos, formaPagamento, tipoCartao, parcelas, 10)
    
    setValorFinal(resultado.valorFinal)
    setInfoPagamento({
      valorParcela: resultado.valorParcela,
      numParcelas: resultado.numParcelas,
      taxaAplicada: resultado.taxaAplicada
    })
  }

  function adicionarModalidade() { setItensMatricula([...itensMatricula, { modalidadeId: "", turmaId: "" }]) }
  function removerModalidade(i: number) { const nova = [...itensMatricula]; nova.splice(i,1); setItensMatricula(nova) }
  
  function atualizarModalidade(i: number, modalidadeId: string) { 
    const nova = [...itensMatricula]; 
    nova[i] = { modalidadeId, turmaId: "" }; 
    setItensMatricula(nova) 
  }
  
  function atualizarTurma(i: number, turmaId: string) { 
    const nova = [...itensMatricula]; 
    nova[i].turmaId = turmaId; 
    setItensMatricula(nova) 
  }
  
  function turmasDaModalidade(modalidadeId: string) { 
    return todasTurmas.filter(t => String(t.modalidade_id) === String(modalidadeId)) 
  }

  async function gerarNumeroMatricula() {
    const { count, error } = await supabase.from("alunos").select("*", { count: "exact", head: true });
    if (error || count === null) return "CT001";
    return `CT${(count + 1).toString().padStart(3, "0")}`;
  }

  function formatarMesReferencia(dataVencimento: Date) {
    const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]
    return `${meses[dataVencimento.getMonth()]} de ${dataVencimento.getFullYear()}`
  }

  function gerarTermoPDF() {
    const doc = new jsPDF()
    let y = 20

    doc.setFontSize(14)
    doc.text("TERMO DE CIÊNCIA, RESPONSABILIDADE E AUTORIZAÇÕES", 105, y, { align: "center" })
    y += 8
    doc.setFontSize(12)
    doc.text("CT OKINAWA", 105, y, { align: "center" })
    y += 15

    doc.setFontSize(10)
    
    if (aluno.menor) {
      const introTextMenor = `Eu, ${aluno.responsavel_nome || "________________________________________"}, inscrito(a) no CPF nº ${aluno.responsavel_cpf || "____________________"}, na condição de responsável legal pelo(a) aluno(a) menor ${aluno.nome || "________________________________________"}, declaro, para todos os fins de direito, que:`
      const splitIntro = doc.splitTextToSize(introTextMenor, 170)
      doc.text(splitIntro, 15, y)
      y += splitIntro.length * 6 + 5
    } else {
      const introText = `Eu, ${aluno.nome || "________________________________________"}, inscrito(a) no CPF nº ${aluno.cpf || "____________________"}, declaro, para todos os fins de direito, que:`
      const splitIntro = doc.splitTextToSize(introText, 170)
      doc.text(splitIntro, 15, y)
      y += splitIntro.length * 6 + 5
    }

    const clausulas = [
      `1. DA CIÊNCIA DO REGULAMENTO: Declaro que recebi, li, compreendi e tive acesso ao Regulamento Interno do CT OKINAWA, estando plenamente ciente de todas as normas de funcionamento, conduta, disciplina e organização do espaço.`,
      `2. DA PRÁTICA DE ATIVIDADE FÍSICA E RISCOS: Declaro estar ciente de que a prática de artes marciais envolve riscos inerentes. Assumo integral responsabilidade pela participação, isentando o CT OKINAWA de acidentes que não sejam oriundos de dolo ou negligência direta.`,
      `3. DAS CONDIÇÕES DE SAÚDE: Declaro que: ( X ) O aluno encontra-se apto à prática de atividades físicas. ${aluno.problema_saude ? `( X ) Informei previamente a seguinte condição de saúde: ${aluno.saude_detalhes}` : `( ) Informei previamente alguma condição de saúde relevante.`}`,
      `4. DO USO DE IMAGEM, VOZ E IDENTIDADE: Autorizo o CT OKINAWA a captar e utilizar imagem, voz e nome do aluno para fins institucionais, promocionais e de divulgação, sem limitação territorial e por prazo indeterminado, sem qualquer remuneração.`,
      `5. LGPD (LEI 13.709/2018): Autorizo o tratamento dos meus dados pessoais e dos dados do aluno menor, exclusivamente para fins de gestão acadêmica, financeira e comunicação, ciente de que posso solicitar a exclusão a qualquer momento.`,
      `6. DAS RESPONSABILIDADES: O descumprimento das normas poderá resultar em medidas disciplinares. O CT não se responsabiliza por ocorrências fora de suas dependências ou por ações de terceiros.`,
      `7. DAS OBRIGAÇÕES FINANCEIRAS: A mensalidade possui vencimento fixo. O não pagamento poderá acarretar restrição de acesso às atividades até a devida regularização.`,
      `8. DECLARAÇÃO FINAL: Declaro que todas as informações prestadas são verdadeiras e que este termo possui validade jurídica, não podendo alegar desconhecimento.`
    ]

    clausulas.forEach(clausula => {
      const splitText = doc.splitTextToSize(clausula, 170)
      if (y + splitText.length * 6 > 260) { doc.addPage(); y = 20; }
      doc.text(splitText, 15, y)
      y += splitText.length * 6 + 4
    })

    if (y > 220) { doc.addPage(); y = 20; }
    y += 10
    
    doc.text(`Nome do Aluno: ${aluno.nome || "_________________________________________"}`, 15, y); y += 6
    doc.text(`CPF do Aluno: ${aluno.cpf || "____________________"}`, 15, y); y += 6
    if (aluno.menor) {
      doc.text(`Responsável Legal: ${aluno.responsavel_nome || "_________________________________________"}`, 15, y); y += 6
    }
    doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 15, y); y += 20

    doc.setLineWidth(0.5)
    doc.line(15, y, 90, y)
    doc.line(110, y, 185, y)
    y += 5
    
    const assinaturaAluno = aluno.menor 
      ? aluno.responsavel_nome || "Assinatura do Responsável" 
      : aluno.nome || "Assinatura do Aluno"

    doc.text(assinaturaAluno, 15, y)
    doc.text(`CT OKINAWA`, 110, y)

    doc.save(`Termo_Responsabilidade_${aluno.nome || "Aluno"}.pdf`)
    setTermoAceito(true)
  }

  async function salvarMatricula() {
    if (!caixaAberto) return alert("❌ Caixa não está aberto.")
    
    const isValid = itensMatricula.length > 0 && itensMatricula.every(i => i.modalidadeId !== "")
    if (!aluno.nome.trim() || !isValid) return alert("Preencha o nome e selecione pelo menos uma modalidade.")
    if (descValor && senhaDiretor !== "984215") return alert("❌ Senha de Diretoria incorreta.")
    if (!termoAceito) return alert("⚠️ Gere e aceite o Termo antes de finalizar.")
    if ((formaPagamento === "Pix" || formaPagamento === "Cartão") && valorFinal > 0 && !codigoPagamento.trim()) return alert("⚠️ Insira o código de autorização.")

    setLoading(true)
    
    try {
      const numeroMatricula = await gerarNumeroMatricula()
      const alunoParaInserir = {
        nome: aluno.nome.trim(), cpf: aluno.cpf || null,
        nascimento: aluno.nascimento || null, whatsapp: aluno.whatsapp || null,
        email: aluno.email || null, endereco: aluno.endereco || null,
        menor: aluno.menor,
        responsavel_nome: aluno.responsavel_nome || null,
        responsavel_cpf: aluno.responsavel_cpf || null,
        responsavel_whatsapp: aluno.responsavel_whatsapp || null,
        responsavel_email: aluno.responsavel_email || null,
        problema_saude: aluno.problema_saude, saude_detalhes: aluno.saude_detalhes || null,
        usa_remedio: aluno.usa_remedio, remedio_detalhes: aluno.remedio_detalhes || null,
        convenio_id: aluno.convenio_id?.trim() || null,
        escola_id: aluno.escola_id?.trim() || null,
        numero_matricula: numeroMatricula, status: "ativo",
        termo_assinado: true
      }

      const { data: novoAluno, error: errAluno } = await supabase.from("alunos").insert([alunoParaInserir]).select().single()
      if (errAluno) throw new Error(`Erro ao inserir aluno: ${errAluno.message}`)
      const alunoId = novoAluno.id

      if (descValor) {
        const meses = 999 
        await supabase.from("descontos_especiais").insert([{
          aluno_id: alunoId, tipo: descTipo, valor: Number(descValor), meses_duracao: meses, meses_restantes: meses, recorrente: true, status: "ativo"
        }])
      }

      const matriculasInseridas = []
      for (const item of itensMatricula) {
        const turmaIdParaSalvar = (!item.turmaId || item.turmaId === "sem_turma") ? null : item.turmaId
        
        const { data: mat, error: errMat } = await supabase.from("matriculas").insert([{ aluno_id: alunoId, turma_id: turmaIdParaSalvar, status: "ativo" }]).select().single()
        if (errMat) throw new Error(`Erro ao vincular matrícula: ${errMat.message}`)
        
        matriculasInseridas.push({ ...mat, modalidade_id: item.modalidadeId })
      }

      const hoje = new Date()
      const diaVencimento = hoje.getDate();

      for (const mat of matriculasInseridas) {
        const modalidade = modalidades.find(m => m.id === mat.modalidade_id)
        
        let valorOriginal = modalidade?.valor_geral || 0
        const valorBase = modalidade?.valor_base || 0

        if (aluno.escola_id) {
          const escola = escolas.find(e => e.id === aluno.escola_id)
          if (escola) {
            const descontoEscola = escola.tipo_desconto === "percentual" ? valorOriginal * (escola.valor_desconto / 100) : escola.valor_desconto;
            valorOriginal = Math.max(0, valorOriginal - descontoEscola);
          }
        }

        for (let i = 1; i <= 12; i++) {
          const vencimento = new Date(hoje.getFullYear(), hoje.getMonth() + i, diaVencimento)
          const { valorFinal: valorComDesconto, isento } = await calcularDescontosMensalidade(alunoId, valorOriginal)

          await supabase.from("mensalidades").insert([{
            aluno_id: alunoId, matricula_id: mat.id, vencimento: vencimento.toISOString().slice(0,10),
            valor: valorComDesconto, valor_base: valorBase, status: isento ? "isento" : "pendente", mes_referente: formatarMesReferencia(vencimento)
          }])
        }
      }

      if (valorFinal > 0) {
        await supabase.from("caixa").insert([{
          caixa_turno_id: caixaAberto.id, tipo: "matricula", nome: `Matrícula ${aluno.nome}`, valor: valorFinal,
          valor_base: valorGeralTotal, forma_pagamento: formaPagamento, tipo_cartao: formaPagamento === "Cartão" ? tipoCartao : null,
          parcelas: formaPagamento === "Cartão" && tipoCartao === "Crédito" ? parcelas : null, codigo_pagamento: codigoPagamento || null,
          aluno_id: alunoId, data: new Date().toISOString(), cancelado: false
        }])
      }

      const proxMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, diaVencimento)
      gerarRecibo(numeroMatricula, formatarMesReferencia(proxMes))
      
      alert(`✅ Matrícula realizada! Nº ${numeroMatricula}`)
      setAluno({ nome: "", cpf: "", nascimento: "", whatsapp: "", email: "", endereco: "", menor: false, responsavel_nome: "", responsavel_cpf: "", responsavel_whatsapp: "", responsavel_email: "", problema_saude: false, saude_detalhes: "", usa_remedio: false, remedio_detalhes: "", convenio_id: "", escola_id: "" })
      setItensMatricula([])
      setCodigoPagamento("")
      setDescValor("")
      setSenhaDiretor("")
      setTermoAceito(false)
    } catch (err: any) {
      console.error("ERRO:", err)
      alert("Erro: " + err.message)
    } finally {
      setLoading(false)
    }
  }

  function gerarRecibo(numeroMatricula: string, mesReferente: string) {
    const detalhes = itensMatricula.map(item => {
      const mod = modalidades.find(m => m.id === item.modalidadeId)
      const turma = todasTurmas.find(t => t.id === item.turmaId)
      
      if (!turma) {
        return `<div style="margin-bottom: 4px;">${mod?.nome} (Acesso Livre)</div>`
      }

      const dias = turma.dias_semana ? turma.dias_semana : ''
      const horario = turma.hora_inicio && turma.hora_fim ? `(${turma.hora_inicio} às ${turma.hora_fim})` : ''
      const textoHorario = dias || horario ? `<br/><span style="font-size: 8pt; color: #444;">${dias} ${horario}</span>` : ''

      return `<div style="margin-bottom: 4px;">${mod?.nome} - ${turma.nome}${textoHorario}</div>`
    }).join("")
    
    const desconto = valorGeralTotal - (valorFinal - (valorFinal * (infoPagamento.taxaAplicada/100)))
    const juros = valorFinal * (infoPagamento.taxaAplicada/100)
    const nomeEscola = aluno.escola_id ? escolas.find(e => e.id === aluno.escola_id)?.nome : null;

    const w = window.open("", "", "width=400,height=700")
    
    w?.document.write(`
      <html><head><title>Recibo de Matrícula</title><style>
      * { margin: 0; padding: 0; box-sizing: border-box; } 
      body { 
        width: 48mm; 
        margin: 0 auto; 
        padding: 2mm; 
        font-family: monospace; 
        font-size: 10pt; 
        line-height: 1.2; 
        overflow-wrap: break-word;
        word-wrap: break-word;
      }
      .logo { text-align: center; margin-bottom: 4px; } 
      .logo img { max-width: 40mm; height: auto; } 
      .titulo { text-align: center; font-weight: bold; font-size: 12pt; margin: 4px 0; }
      hr { border: none; border-top: 1px dashed #000; margin: 4px 0; } 
      .total { font-weight: bold; font-size: 11pt; } 
      .verse { text-align: center; margin-top: 8px; font-style: italic; font-size: 9pt; } 
      .center { text-align: center; }
      </style></head><body>
        <div class="logo"><img src="${window.location.origin}/logo-color.png" alt="Logo" /></div>
        <div class="titulo">CT OKINAWA</div><div class="center">Disciplina • Respeito • Evolução</div><hr/>
        <div class="center"><b>RECIBO DE MATRÍCULA</b></div><hr/>
        <div><b>Nº Matrícula:</b> ${numeroMatricula}</div><div><b>Aluno:</b> ${aluno.nome}</div><div><b>CPF:</b> ${aluno.cpf || '---'}</div>
        ${aluno.menor ? `<div><b>Responsável:</b> ${aluno.responsavel_nome}</div>` : ''}
        ${nomeEscola ? `<div><b>Escola Parceira:</b> ${nomeEscola}</div>` : ''}
        <hr/><div><b>Modalidades/Turmas:</b></div>${detalhes}<hr/>
        <div><b>Valor Geral:</b> R$ ${valorGeralTotal.toFixed(2)}</div>
        <div><b>Desconto Aplicado:</b> R$ ${desconto.toFixed(2)}</div>
        ${juros > 0 ? `<div><b>Juros Parcelamento:</b> R$ ${juros.toFixed(2)}</div>` : ''}
        <div class="total"><b>Total pago:</b> R$ ${valorFinal.toFixed(2)}</div>
        <div><b>Pagamento:</b> ${formaPagamento}${formaPagamento === "Cartão" ? ` - ${tipoCartao} ${parcelas}` : ""}</div>
        ${infoPagamento.numParcelas > 1 ? `<div><b>Parcelas:</b> ${infoPagamento.numParcelas}x de R$ ${infoPagamento.valorParcela.toFixed(2)}</div>` : ''}
        ${codigoPagamento ? `<div><b>Cód. Autorização:</b> ${codigoPagamento}</div>` : ''}
        <hr/><div><b>Data:</b> ${new Date().toLocaleString()}</div>
        <div class="verse">"Confie no Senhor de todo o seu coração"<br/>Provérbios 3:5</div>
        <div class="center">Obrigado por confiar no CT Okinawa! 🙏</div>
        <script>window.onload = () => { setTimeout(() => { window.print(); setTimeout(() => window.close(), 500); }, 200); }</script>
      </body></html>
    `)
    w?.document.close()
  }

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-xl shadow">
      <h1 className="text-2xl font-bold mb-6 text-gray-800">Nova Matrícula</h1>
      
      {!caixaAberto && <div className="bg-red-100 border border-red-400 text-red-700 p-4 mb-6 rounded-lg font-medium flex items-center gap-2">⚠️ Caixa fechado. Abra o caixa no menu lateral para liberar as matrículas.</div>}

      <div className="space-y-8">
        
        {/* BLOCO 1: DADOS DO ALUNO */}
        <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
          <h2 className="text-lg font-bold text-gray-700 mb-4 border-b pb-2">1. Dados do Aluno</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <input className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" placeholder="Nome completo" value={aluno.nome} onChange={e => setAluno({...aluno, nome: e.target.value})} />
            <input className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" placeholder="CPF" value={aluno.cpf} onChange={e => setAluno({...aluno, cpf: e.target.value})} />
            <div>
              <label className="block text-xs text-gray-500 mb-1 ml-1">Data de Nascimento</label>
              <input type="date" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" value={aluno.nascimento} onChange={e => setAluno({...aluno, nascimento: e.target.value})} />
            </div>
            <input className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" placeholder="WhatsApp" value={aluno.whatsapp} onChange={e => setAluno({...aluno, whatsapp: e.target.value})} />
            <input className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" placeholder="Email" value={aluno.email} onChange={e => setAluno({...aluno, email: e.target.value})} />
            <input className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none col-span-1" placeholder="Endereço Completo" value={aluno.endereco} onChange={e => setAluno({...aluno, endereco: e.target.value})} />
          </div>

          <label className="flex items-center gap-2 mt-4 cursor-pointer font-medium text-gray-700 w-fit">
            <input type="checkbox" className="w-5 h-5 text-red-600 rounded" checked={aluno.menor} onChange={e => setAluno({...aluno, menor: e.target.checked})} /> 
            O aluno é menor de idade?
          </label>

          {aluno.menor && (
            <div className="grid md:grid-cols-2 gap-4 mt-4 bg-white p-4 rounded-lg border border-gray-200">
              <input className="w-full p-3 border rounded-lg" placeholder="Nome do Responsável" value={aluno.responsavel_nome} onChange={e => setAluno({...aluno, responsavel_nome: e.target.value})} />
              <input className="w-full p-3 border rounded-lg" placeholder="CPF do Responsável" value={aluno.responsavel_cpf} onChange={e => setAluno({...aluno, responsavel_cpf: e.target.value})} />
              <input className="w-full p-3 border rounded-lg" placeholder="WhatsApp do Responsável" value={aluno.responsavel_whatsapp} onChange={e => setAluno({...aluno, responsavel_whatsapp: e.target.value})} />
              <input className="w-full p-3 border rounded-lg" placeholder="Email do Responsável" value={aluno.responsavel_email} onChange={e => setAluno({...aluno, responsavel_email: e.target.value})} />
            </div>
          )}
        </div>

        {/* BLOCO 2: SAÚDE */}
        <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
          <h2 className="text-lg font-bold text-gray-700 mb-4 border-b pb-2">2. Informações de Saúde</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-700 mb-2">
                <input type="checkbox" className="w-5 h-5 text-red-600 rounded" checked={aluno.problema_saude} onChange={e => setAluno({...aluno, problema_saude: e.target.checked})} /> 
                Possui problema de saúde?
              </label>
              {aluno.problema_saude && <textarea className="w-full border rounded-lg p-2 text-sm" placeholder="Descreva aqui..." value={aluno.saude_detalhes} onChange={e => setAluno({...aluno, saude_detalhes: e.target.value})} />}
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-700 mb-2">
                <input type="checkbox" className="w-5 h-5 text-red-600 rounded" checked={aluno.usa_remedio} onChange={e => setAluno({...aluno, usa_remedio: e.target.checked})} /> 
                Faz uso de remédio contínuo?
              </label>
              {aluno.usa_remedio && <textarea className="w-full border rounded-lg p-2 text-sm" placeholder="Descreva aqui..." value={aluno.remedio_detalhes} onChange={e => setAluno({...aluno, remedio_detalhes: e.target.value})} />}
            </div>
          </div>
        </div>

        {/* BLOCO 3: MODALIDADES */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex justify-between items-center mb-4 border-b pb-2">
            <h2 className="text-lg font-bold text-gray-700">3. Modalidades e Turmas</h2>
            <button type="button" onClick={adicionarModalidade} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">+ Adicionar</button>
          </div>
          
          {itensMatricula.length === 0 && <p className="text-sm text-gray-500 text-center py-4">Adicione pelo menos uma modalidade.</p>}
          
          <div className="space-y-3">
            {itensMatricula.map((item, idx) => {
              const turmasDisponiveis = turmasDaModalidade(item.modalidadeId)
              return (
                <div key={idx} className="flex flex-col md:flex-row gap-3 items-center bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <select className="w-full p-2 border rounded-lg bg-white" value={item.modalidadeId} onChange={e => atualizarModalidade(idx, e.target.value)}>
                    <option value="">Selecione a modalidade</option>
                    {modalidades.map(mod => <option key={mod.id} value={mod.id}>{mod.nome} - R$ {mod.valor_geral}</option>)}
                  </select>
                  <select className="w-full p-2 border rounded-lg bg-white" value={item.turmaId} onChange={e => atualizarTurma(idx, e.target.value)} disabled={!item.modalidadeId}>
                    <option value="">Selecione a turma (Opcional)</option>
                    <option value="sem_turma">Sem Turma (Acesso Livre)</option>
                    {turmasDisponiveis.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
                  </select>
                  <button type="button" onClick={() => removerModalidade(idx)} className="bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold hover:bg-red-200 transition-colors w-full md:w-auto">Remover</button>
                </div>
              )
            })}
          </div>
        </div>

        {/* BLOCO 4: DESCONTOS E PAGAMENTO */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
            <h2 className="text-lg font-bold text-gray-700 mb-4 border-b pb-2">4. Descontos e Convênios</h2>
            <div className="space-y-3">
              <select className="w-full p-3 border rounded-lg bg-white" value={aluno.escola_id} onChange={e => setAluno({...aluno, escola_id: e.target.value})}>
                <option value="">Nenhuma Escola Parceira</option>
                {escolas.map(e => <option key={e.id} value={e.id}>{e.nome} - {e.tipo_desconto === "percentual" ? `${e.valor_desconto}%` : `R$ ${e.valor_desconto}`}</option>)}
              </select>
              <select className="w-full p-3 border rounded-lg bg-white" value={aluno.convenio_id} onChange={e => setAluno({...aluno, convenio_id: e.target.value})}>
                <option value="">Nenhum convênio</option>
                {convenios.map(c => <option key={c.id} value={c.id}>{c.nome} - {c.tipo === "percentual" ? `${c.desconto}%` : `R$ ${c.desconto}`}</option>)}
              </select>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-300">
              <label className="block font-bold text-red-700 mb-2 flex items-center gap-1"><Lock size={16}/> Desconto Diretoria (Opcional)</label>
              <div className="grid grid-cols-2 gap-2 mb-2">
                 <select className="p-2 border rounded-lg" value={descTipo} onChange={e => setDescTipo(e.target.value)}>
                   <option value="fixo">R$ Fixo</option>
                   <option value="percentual">%</option>
                 </select>
                 <input type="number" className="p-2 border rounded-lg" placeholder="Valor" value={descValor} onChange={e => setDescValor(e.target.value)} />
              </div>
              {descValor && (
                <input type="password" className="w-full p-2 border border-red-300 rounded-lg bg-red-50" placeholder="Senha do Diretor" value={senhaDiretor} onChange={e => setSenhaDiretor(e.target.value)} />
              )}
            </div>
          </div>

          <div className="bg-blue-50 p-5 rounded-xl border border-blue-200">
            <h2 className="text-lg font-bold text-blue-800 mb-4 border-b border-blue-200 pb-2">5. Forma de Pagamento</h2>
            <select className="w-full p-3 border rounded-lg mb-3" value={formaPagamento} onChange={e => setFormaPagamento(e.target.value)}>
              <option>Pix</option><option>Dinheiro</option><option>Cartão</option>
            </select>
            
            {formaPagamento === "Cartão" && (
              <div className="grid grid-cols-2 gap-2 mb-3">
                <select className="w-full p-2 border rounded-lg" value={tipoCartao} onChange={e => setTipoCartao(e.target.value)}>
                  <option>Débito</option><option>Crédito</option>
                </select>
                {tipoCartao === "Crédito" && (
                  <select className="w-full p-2 border rounded-lg" value={parcelas} onChange={e => setParcelas(e.target.value)}>
                    {Array.from({ length: 21 }, (_, i) => i + 1).map(n => <option key={n} value={`${n}x`}>{n}x</option>)}
                  </select>
                )}
              </div>
            )}

            {(formaPagamento === "Pix" || formaPagamento === "Cartão") && valorFinal > 0 && (
              <div className="mt-2">
                <label className="block text-sm font-semibold mb-1 text-red-600">Cód. Autorização (Maquininha)</label>
                <input className="w-full p-3 border border-red-300 rounded-lg" placeholder="Digite o código" value={codigoPagamento} onChange={e => setCodigoPagamento(e.target.value)} />
              </div>
            )}
          </div>
        </div>

        {/* BLOCO 5: TERMO E RESUMO FINAL */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="border border-blue-200 p-5 rounded-xl bg-white">
            <h3 className="font-bold text-blue-800 mb-2 flex items-center gap-2"><FileText size={18}/> Termo de Responsabilidade</h3>
            <p className="text-sm text-gray-500 mb-3">Gere o termo em PDF, colha a assinatura e marque a caixa abaixo.</p>
            <button type="button" onClick={gerarTermoPDF} className="w-full bg-blue-600 text-white p-3 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 mb-3 font-medium">
              <FileText size={18}/> Gerar Termo em PDF
            </button>
            {termoAceito && (
              <div className="flex items-center gap-2 text-green-700 bg-green-50 p-2 rounded border border-green-200 mb-3 text-sm">
                <CheckCircle size={16}/> Termo gerado com sucesso.
              </div>
            )}
            <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={termoAceito} onChange={e => setTermoAceito(e.target.checked)} className="mt-1 w-4 h-4" />
              <span>Confirmo que o Termo foi assinado.</span>
            </label>
          </div>

          <div className="bg-gray-800 text-white p-5 rounded-xl shadow-lg flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold mb-4 border-b border-gray-600 pb-2">Resumo Financeiro</h3>
              <div className="space-y-2 text-sm text-gray-300">
                <div className="flex justify-between"><span>Valor Geral:</span> <span>R$ {valorGeralTotal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Descontos:</span> <span className="text-green-400">- R$ {(valorGeralTotal - (valorFinal - (valorFinal * (infoPagamento.taxaAplicada/100)))).toFixed(2)}</span></div>
                {infoPagamento.taxaAplicada > 0 && (
                  <div className="flex justify-between"><span>Juros (Cartão):</span> <span className="text-red-400">+ R$ {(valorFinal * (infoPagamento.taxaAplicada/100)).toFixed(2)}</span></div>
                )}
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-600">
              <p className="text-gray-300 text-sm">Total a Pagar</p>
              <p className="text-3xl font-bold text-green-400 mb-1">R$ {valorFinal.toFixed(2)}</p>
              {infoPagamento.numParcelas > 1 && <p className="text-sm text-gray-300">em {infoPagamento.numParcelas}x de R$ {infoPagamento.valorParcela.toFixed(2)}</p>}
            </div>
          </div>
        </div>

        <button onClick={salvarMatricula} disabled={loading || !caixaAberto || !termoAceito} className="w-full bg-red-600 text-white p-4 rounded-xl shadow-md disabled:opacity-50 font-bold text-lg hover:bg-red-700 transition-colors">
          {loading ? "Processando..." : "Confirmar Matrícula"}
        </button>
      </div>
    </div>
  )
}

export default function Matricula() {
  return (
    <Suspense fallback={<div className="p-6 text-center">Carregando...</div>}>
      <MatriculaContent />
    </Suspense>
  )
}