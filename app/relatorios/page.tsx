"use client"

import { useEffect, useState } from "react"
import { supabase } from "../../lib/supabase"
import AdminGuard from "../../components/AdminGuard"
import { BarChart3, Printer, CheckCircle, RefreshCw, ShoppingCart, Users, MessageCircle, AlertTriangle } from "lucide-react"

type Professor = { id: string; nome: string; comissao: number }
type Movimentacao = { id: string; aluno_nome: string; turma_nome: string; data: string; tipo: string; valor_base: number; valor_comissao: number }
type Presenca = { id: string; aluno_nome: string; turma_nome: string; data: string; status: string }
type ProfissionalSaude = { id: string; nome: string; especialidade: string; modelo_repasse: string; valor_repasse: number }
type AtendimentoSaude = { id: string; paciente_nome: string; data: string; servico_nome: string; valor: number }

type Parceiro = { id: string; nome_completo: string; percentual_parceiro: number }
type Repasse = { id: string; mensalidade_id: string; valor_repasse: number; status: string; data_repasse: string | null; mensalidades: any }
type ParceiroVenda = { id: string; produto: string; valor: number; data: string }
type Inadimplente = { id: string; nome: string; whatsapp: string; vencimento: string; valor: number; dias_atraso: number }

export default function RelatoriosPage() {
  const [aba, setAba] = useState("professores")

  // Professores
  const [professores, setProfessores] = useState<Professor[]>([])
  const [professorSelecionado, setProfessorSelecionado] = useState("")
  const [dataInicioProf, setDataInicioProf] = useState("")
  const [dataFimProf, setDataFimProf] = useState("")
  const [movimentacoesProf, setMovimentacoesProf] = useState<Movimentacao[]>([])
  const [totalComissaoProf, setTotalComissaoProf] = useState(0)
  const [loadingProf, setLoadingProf] = useState(false)

  // Presença
  const [presencas, setPresencas] = useState<Presenca[]>([])
  const [turmasList, setTurmasList] = useState<any[]>([])
  const [filtroTurmaPresenca, setFiltroTurmaPresenca] = useState("")
  const [dataInicioPres, setDataInicioPres] = useState("")
  const [dataFimPres, setDataFimPres] = useState("")
  const [loadingPres, setLoadingPres] = useState(false)

  // Turmas
  const [modalidades, setModalidades] = useState<any[]>([])
  const [turmas, setTurmas] = useState<any[]>([])
  const [modalidadeSelecionada, setModalidadeSelecionada] = useState("")
  const [turmaSelecionada, setTurmaSelecionada] = useState("")
  const [alunosTurma, setAlunosTurma] = useState<any[]>([])

  // Parceiros
  const [parceiros, setParceiros] = useState<Parceiro[]>([])
  const [parceiroSelecionado, setParceiroSelecionado] = useState("")
  const [dataInicioParceiro, setDataInicioParceiro] = useState("")
  const [dataFimParceiro, setDataFimParceiro] = useState("")
  const [repasses, setRepasses] = useState<Repasse[]>([])
  const [totalPendenteParceiro, setTotalPendenteParceiro] = useState(0)
  const [totalPagoParceiro, setTotalPagoParceiro] = useState(0)
  const [loadingParceiro, setLoadingParceiro] = useState(false)
  
  const [vendasParceiro, setVendasParceiro] = useState<ParceiroVenda[]>([])
  const [totalVendasParceiro, setTotalVendasParceiro] = useState(0)
  const [loadingVendas, setLoadingVendas] = useState(false)

  // Inadimplentes
  const [inadimplentes, setInadimplentes] = useState<Inadimplente[]>([])
  const [loadingInadimplentes, setLoadingInadimplentes] = useState(false)

  // SAÚDE
  const [profissionaisSaude, setProfissionaisSaude] = useState<ProfissionalSaude[]>([])
  const [profSaudeSelecionado, setProfSaudeSelecionado] = useState("")
  const [dataInicioSaude, setDataInicioSaude] = useState("")
  const [dataFimSaude, setDataFimSaude] = useState("")
  const [atendimentosSaude, setAtendimentosSaude] = useState<AtendimentoSaude[]>([])
  const [totalFaturadoSaude, setTotalFaturadoSaude] = useState(0)
  const [loadingSaude, setLoadingSaude] = useState(false)

  // BALANÇO MENSAL
  const [mesBalanco, setMesBalanco] = useState(new Date().toISOString().slice(0, 7))
  const [balanco, setBalanco] = useState({ receitas: 0, despesas: 0, detalheReceitas: [] as any[], detalheDespesas: [] as any[] })
  const [loadingBalanco, setLoadingBalanco] = useState(false)

  useEffect(() => { carregarDadosBase() }, [])

  useEffect(() => {
    if (aba === "professores" && professorSelecionado && dataInicioProf && dataFimProf) carregarRelatorioProfessor()
  }, [professorSelecionado, dataInicioProf, dataFimProf, aba])

  useEffect(() => {
    if (aba === "saude" && profSaudeSelecionado && dataInicioSaude && dataFimSaude) carregarRelatorioSaude()
  }, [profSaudeSelecionado, dataInicioSaude, dataFimSaude, aba])

  useEffect(() => {
    if (aba === "presenca") carregarPresencas()
  }, [filtroTurmaPresenca, dataInicioPres, dataFimPres, aba])

  useEffect(() => {
    if (aba === "turmas") carregarModalidadesTurmas()
  }, [modalidadeSelecionada, aba])

  useEffect(() => {
    if (aba === "turmas" && turmaSelecionada) carregarAlunosPorTurma()
  }, [turmaSelecionada])

  useEffect(() => {
    if (aba === "parceiros" && parceiroSelecionado && dataInicioParceiro && dataFimParceiro) {
      carregarRelatorioParceiro()
      carregarVendasParceiro()
    }
  }, [parceiroSelecionado, dataInicioParceiro, dataFimParceiro, aba])

  useEffect(() => {
    if (aba === "inadimplentes") carregarInadimplentes()
  }, [aba])

  useEffect(() => {
    if (aba === "balanco") carregarBalanco()
  }, [aba, mesBalanco])

  async function carregarDadosBase() {
    // --- CORREÇÃO AQUI: Busca manual para não depender de JOIN do banco ---
    const { data: profs } = await supabase.from("profissionais").select("*").order("nome_completo")
    const { data: vincs } = await supabase.from("vinculos_profissional").select("*")

    const professoresMapeados = (profs || []).filter(p => {
      const v = vincs?.find((v: any) => v.profissional_id === p.id && v.tipo_vinculo === "PROFESSOR")
      return !!v
    }).map((p: any) => {
      const v = vincs?.find((v: any) => v.profissional_id === p.id && v.tipo_vinculo === "PROFESSOR")
      return { id: p.id, nome: p.nome_completo, comissao: v?.percentual_professor || 0 }
    })
    setProfessores(professoresMapeados)

    const parceirosMapeados = (profs || []).filter(p => {
      const v = vincs?.find((v: any) => v.profissional_id === p.id && v.tipo_vinculo === "PARCEIRO")
      return !!v
    }).map((p: any) => {
      const v = vincs?.find((v: any) => v.profissional_id === p.id && v.tipo_vinculo === "PARCEIRO")
      return { id: p.id, nome_completo: p.nome_completo, percentual_parceiro: v?.percentual_parceiro || 0 }
    })
    setParceiros(parceirosMapeados)
    // ----------------------------------------------------------------------
    
    const { data: turmasData } = await supabase.from("turmas").select("*, modalidades(nome)").eq("status", "ativo")
    setTurmasList(turmasData || [])
    
    const { data: mods } = await supabase.from("modalidades").select("*").eq("status", "ativo")
    setModalidades(mods || [])
    
    const { data: turmasCompletas } = await supabase.from("turmas").select("*, modalidades(*)").eq("status", "ativo")
    setTurmas(turmasCompletas || [])
    
    const { data: saude } = await supabase.from("profissionais_saude").select("*").eq("status", "ativo")
    setProfissionaisSaude(saude || [])
  }

  // --- FUNÇÕES DE PROFESSORES ---
  async function carregarRelatorioProfessor() {
    setLoadingProf(true)
    const { data: turmasProfessor } = await supabase.from("turmas").select("id, nome").eq("professor_id", professorSelecionado).eq("status", "ativo")
    if (!turmasProfessor?.length) { setMovimentacoesProf([]); setTotalComissaoProf(0); setLoadingProf(false); return; }
    
    const turmaIds = turmasProfessor.map(t => t.id)
    const { data: matriculas } = await supabase.from("matriculas").select("id, aluno_id, turma_id, alunos ( id, nome )").in("turma_id", turmaIds).eq("status", "ativo")
    if (!matriculas?.length) { setMovimentacoesProf([]); setTotalComissaoProf(0); setLoadingProf(false); return; }
    
    const matriculaPorAluno = new Map()
    for (const m of matriculas) {
      let alunoNome = "?"
      if (m.alunos) {
        if (Array.isArray(m.alunos) && m.alunos.length > 0) alunoNome = m.alunos[0]?.nome || "?"
        else if (typeof m.alunos === "object" && m.alunos !== null) alunoNome = (m.alunos as any).nome || "?"
      }
      matriculaPorAluno.set(m.aluno_id, { turmaId: m.turma_id, alunoNome })
    }
    
    const alunoIds = Array.from(matriculaPorAluno.keys())
    const { data: movimentacoes } = await supabase.from("caixa").select("*").in("aluno_id", alunoIds).in("tipo", ["matricula", "mensalidade"]).eq("cancelado", false).gte("data", `${dataInicioProf}T00:00:00`).lte("data", `${dataFimProf}T23:59:59`)
    
    const professor = professores.find(p => p.id === professorSelecionado)
    const comissaoPercent = professor?.comissao || 0
    
    const lista: Movimentacao[] = []
    let total = 0
    for (const mov of movimentacoes || []) {
      const info = matriculaPorAluno.get(mov.aluno_id)
      if (!info) continue
      const valorBase = Number(mov.valor_base || 0)
      const comissao = valorBase * (comissaoPercent / 100)
      lista.push({ id: mov.id, aluno_nome: info.alunoNome, turma_nome: turmasProfessor.find(t => t.id === info.turmaId)?.nome || "", data: mov.data, tipo: mov.tipo, valor_base: valorBase, valor_comissao: comissao })
      total += comissao
    }
    setMovimentacoesProf(lista)
    setTotalComissaoProf(total)
    setLoadingProf(false)
  }

  function imprimirRelatorioProfessor() {
    const professor = professores.find(p => p.id === professorSelecionado)
    const comissaoPercent = professor?.comissao || 0
    const dataInicioFormatada = new Date(dataInicioProf + "T12:00:00").toLocaleDateString('pt-BR')
    const dataFimFormatada = new Date(dataFimProf + "T12:00:00").toLocaleDateString('pt-BR')
    const valorFormatado = totalComissaoProf.toFixed(2).replace('.', ',')

    const w = window.open("", "", "width=900,height=800")
    w?.document.write(`
      <html><head><title>Relatório e Recibo de Comissão</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #333; background: #fff; font-size: 10pt; margin: 0; padding: 0; }
        .header { text-align: center; border-bottom: 2px solid #cc0000; padding-bottom: 5px; margin-bottom: 15px; }
        .header h1 { font-size: 22px; color: #cc0000; margin: 0; }
        .header p { font-size: 11px; color: #666; margin: 3px 0 0 0; }
        .section-title { font-size: 13px; font-weight: bold; color: #cc0000; margin: 15px 0 10px 0; text-transform: uppercase; border-bottom: 1px solid #eee; padding-bottom: 3px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th { background: #f5f5f5; color: #333; padding: 6px; text-align: left; font-size: 9pt; border-bottom: 2px solid #ccc; }
        td { padding: 6px; border-bottom: 1px solid #eee; font-size: 9pt; }
        .total-table { font-weight: bold; text-align: right; font-size: 11pt; margin-bottom: 20px; page-break-inside: avoid; }
        .total-table span { color: #cc0000; }
        .recibo-box { border: 1px solid #cc0000; padding: 15px; border-radius: 5px; margin-top: 20px; background: #fffbfb; page-break-inside: avoid; }
        .recibo-text { line-height: 1.5; text-align: justify; font-size: 10pt; margin-bottom: 10px; }
        .recibo-valor { font-size: 15px; font-weight: bold; text-align: center; margin: 10px 0; border-top: 1px dashed #ccc; border-bottom: 1px dashed #ccc; padding: 8px 0; }
        .assinaturas { display: flex; justify-content: space-between; margin-top: 40px; page-break-inside: avoid; }
        .assinatura-linha { text-align: center; width: 45%; }
        .linha { border-top: 1px solid #000; margin-bottom: 5px; }
        @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      </style>
      </head><body>
        <div class="header">
          <h1>CT OKINAWA</h1>
          <p>Disciplina • Respeito • Evolução</p>
        </div>
        <div class="section-title">1. Relatório de Comissão</div>
        <p><strong>Professor:</strong> ${professor?.nome} | <strong>Comissão:</strong> ${comissaoPercent}%</p>
        <p><strong>Período:</strong> ${dataInicioFormatada} a ${dataFimFormatada}</p>
        <table>
          <thead><tr><th>Aluno</th><th>Turma</th><th>Data Pgto</th><th>Tipo</th><th>Valor Base</th><th>Comissão</th></tr></thead>
          <tbody>
            ${movimentacoesProf.map(m => `
              <tr><td>${m.aluno_nome}</td><td>${m.turma_nome}</td><td>${new Date(m.data).toLocaleDateString()}</td><td>${m.tipo === 'matricula' ? 'Matrícula' : 'Mensalidade'}</td><td>R$ ${m.valor_base.toFixed(2)}</td><td>R$ ${m.valor_comissao.toFixed(2)}</td></tr>
            `).join('')}
          </tbody>
        </table>
        <div class="total-table">Total de Comissão: <span>R$ ${valorFormatado}</span></div>
        <div class="section-title">2. Recibo de Pagamento</div>
        <div class="recibo-box">
          <div class="recibo-text">Eu, <strong>${professor?.nome}</strong>, declaro para os devidos fins que recebi do <strong>CENTRO DE TREINAMENTO OKINAWA – CT OKINAWA</strong> a quantia abaixo referente ao pagamento de comissão pelos serviços prestados no período supracitado.</div>
          <div class="recibo-valor">Valor Recebido: R$ ${valorFormatado}</div>
          <div class="recibo-text" style="font-size: 9pt; color: #555;">Para clareza e comprovação, assino o presente recibo, concordando com os valores e itens listados no relatório acima.</div>
        </div>
        <div class="assinaturas">
          <div class="assinatura-linha"><div class="linha"></div><p><strong>${professor?.nome}</strong></p><p style="font-size: 9px; color: #666;">Professor(a)</p></div>
          <div class="assinatura-linha"><div class="linha"></div><p><strong>CT OKINAWA</strong></p><p style="font-size: 9px; color: #666;">Coordenação</p></div>
        </div>
        <script>window.onload = () => { setTimeout(() => { window.print(); setTimeout(() => window.close(), 500); }, 300); }</script>
      </body></html>
    `)
    w?.document.close()
  }

  // --- LÓGICA DE SAÚDE ---
  async function carregarRelatorioSaude() {
    setLoadingSaude(true)
    const { data: consultas } = await supabase
      .from("agendamentos_saude")
      .select("*, servicos_saude(nome)")
      .eq("profissional_id", profSaudeSelecionado)
      .eq("status", "compareceu")
      .gte("data_hora", `${dataInicioSaude}T00:00:00`)
      .lte("data_hora", `${dataFimSaude}T23:59:59`)
      .order("data_hora")

    const lista = (consultas || []).map(c => ({
      id: c.id, paciente_nome: c.nome_paciente, data: c.data_hora, servico_nome: c.servicos_saude?.nome || "Consulta", valor: Number(c.valor)
    }))

    const total = lista.reduce((acc, curr) => acc + curr.valor, 0)
    setAtendimentosSaude(lista)
    setTotalFaturadoSaude(total)
    setLoadingSaude(false)
  }

  function imprimirRelatorioSaude() {
    const prof = profissionaisSaude.find(p => p.id === profSaudeSelecionado)
    if (!prof) return

    const dataInicioFormatada = new Date(dataInicioSaude + "T12:00:00").toLocaleDateString('pt-BR')
    const dataFimFormatada = new Date(dataFimSaude + "T12:00:00").toLocaleDateString('pt-BR')
    const isAluguel = prof.modelo_repasse === 'mensalidade'
    const valorRepasse = prof.valor_repasse
    
    let textoRecibo = isAluguel 
      ? `Eu, <strong>${prof.nome}</strong>, declaro que pagou ao <strong>CENTRO DE TREINAMENTO OKINAWA – CT OKINAWA</strong> a quantia de <strong>R$ ${valorRepasse.toFixed(2).replace('.', ',')}</strong> referente à utilização do espaço e equipamentos no período de <strong>${dataInicioFormatada}</strong> a <strong>${dataFimFormatada}</strong>.`
      : `Eu, <strong>${prof.nome}</strong>, declaro que recebi do <strong>CENTRO DE TREINAMENTO OKINAWA – CT OKINAWA</strong> a quantia de <strong>R$ ${((totalFaturadoSaude * valorRepasse) / 100).toFixed(2).replace('.', ',')}</strong> referente ao repasse de ${valorRepasse}% pelos atendimentos realizados no período de <strong>${dataInicioFormatada}</strong> a <strong>${dataFimFormatada}</strong>.`

    const valorAssinatura = isAluguel ? valorRepasse.toFixed(2).replace('.', ',') : ((totalFaturadoSaude * valorRepasse) / 100).toFixed(2).replace('.', ',')

    const w = window.open("", "", "width=900,height=800")
    w?.document.write(`
      <html><head><title>Relatório e Recibo - Saúde</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #333; background: #fff; font-size: 10pt; margin: 0; padding: 0; }
        .header { text-align: center; border-bottom: 2px solid #008080; padding-bottom: 5px; margin-bottom: 15px; }
        .header h1 { font-size: 22px; color: #008080; margin: 0; }
        .header p { font-size: 11px; color: #666; margin: 3px 0 0 0; }
        .section-title { font-size: 13px; font-weight: bold; color: #008080; margin: 15px 0 10px 0; text-transform: uppercase; border-bottom: 1px solid #eee; padding-bottom: 3px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th { background: #f5f5f5; color: #333; padding: 6px; text-align: left; font-size: 9pt; border-bottom: 2px solid #ccc; }
        td { padding: 6px; border-bottom: 1px solid #eee; font-size: 9pt; }
        .total-table { font-weight: bold; text-align: right; font-size: 11pt; margin-bottom: 20px; page-break-inside: avoid; }
        .total-table span { color: #008080; }
        .recibo-box { border: 1px solid #008080; padding: 15px; border-radius: 5px; margin-top: 20px; background: #f0fafa; page-break-inside: avoid; }
        .recibo-text { line-height: 1.5; text-align: justify; font-size: 10pt; margin-bottom: 10px; }
        .recibo-valor { font-size: 15px; font-weight: bold; text-align: center; margin: 10px 0; border-top: 1px dashed #ccc; border-bottom: 1px dashed #ccc; padding: 8px 0; }
        .assinaturas { display: flex; justify-content: space-between; margin-top: 40px; page-break-inside: avoid; }
        .assinatura-linha { text-align: center; width: 45%; }
        .linha { border-top: 1px solid #000; margin-bottom: 5px; }
        @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      </style>
      </head><body>
        <div class="header"><h1>CT OKINAWA</h1><p>Saúde e Performance</p></div>
        <div class="section-title">1. Relatório de Atendimentos</div>
        <p><strong>Profissional:</strong> ${prof.nome} (${prof.especialidade})</p>
        <p><strong>Período:</strong> ${dataInicioFormatada} a ${dataFimFormatada}</p>
        <table>
          <thead><tr><th>Paciente</th><th>Data</th><th>Procedimento</th><th>Valor Cobrado</th></tr></thead>
          <tbody>
            ${atendimentosSaude.map(a => `<tr><td>${a.paciente_nome}</td><td>${new Date(a.data).toLocaleDateString()}</td><td>${a.servico_nome}</td><td>R$ ${a.valor.toFixed(2)}</td></tr>`).join('')}
          </tbody>
        </table>
        <div class="total-table">Total Faturado no Período: <span>R$ ${totalFaturadoSaude.toFixed(2).replace('.', ',')}</span></div>
        <div class="section-title">2. ${isAluguel ? 'Recibo de Aluguel' : 'Recibo de Repasse'}</div>
        <div class="recibo-box">
          <div class="recibo-text">${textoRecibo}</div>
          <div class="recibo-valor">Valor: R$ ${valorAssinatura}</div>
          <div class="recibo-text" style="font-size: 9pt; color: #555;">Para clareza e comprovação, assino o presente recibo.</div>
        </div>
        <div class="assinaturas">
          <div class="assinatura-linha"><div class="linha"></div><p><strong>${prof.nome}</strong></p><p style="font-size: 9px; color: #666;">Profissional de Saúde</p></div>
          <div class="assinatura-linha"><div class="linha"></div><p><strong>CT OKINAWA</strong></p><p style="font-size: 9px; color: #666;">Coordenação</p></div>
        </div>
        <script>window.onload = () => { setTimeout(() => { window.print(); setTimeout(() => window.close(), 500); }, 300); }</script>
      </body></html>
    `)
    w?.document.close()
  }

  // --- BALANÇO MENSAL ---
  async function carregarBalanco() {
    setLoadingBalanco(true)
    const [ano, mes] = mesBalanco.split('-')
    const primeiroDia = `${ano}-${mes}-01T00:00:00`
    const ultimoDia = new Date(Number(ano), Number(mes), 0).toISOString().split('T')[0] + "T23:59:59"

    const { data: receitas } = await supabase.from("caixa").select("*, alunos(nome)").eq("cancelado", false).gte("data", primeiroDia).lte("data", ultimoDia)
    const { data: repassesMes } = await supabase.from("repasses_parceiro").select("valor_repasse").gte("created_at", primeiroDia).lte("created_at", ultimoDia)
    const { data: despesas } = await supabase.from("despesas").select("*").eq("status", "pago").gte("data_pagamento", `${ano}-${mes}-01`).lte("data_pagamento", new Date(Number(ano), Number(mes), 0).toISOString().split('T')[0])

    const totalReceitasBrutas = (receitas || []).reduce((acc, curr) => acc + Number(curr.valor), 0)
    const totalRepasses = (repassesMes || []).reduce((acc, curr) => acc + Number(curr.valor_repasse), 0)
    const receitaLiquidaCT = Math.max(0, totalReceitasBrutas - totalRepasses)
    const totalDespesas = (despesas || []).reduce((acc, curr) => acc + Number(curr.valor), 0)

    setBalanco({ receitas: receitaLiquidaCT, despesas: totalDespesas, detalheReceitas: receitas || [], detalheDespesas: despesas || [] })
    setLoadingBalanco(false)
  }

  function imprimirBalanco() {
    const [ano, mes] = mesBalanco.split('-')
    const nomeMes = new Date(Number(ano), Number(mes) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    const lucro = balanco.receitas - balanco.despesas

    const w = window.open("", "", "width=800,height=800")
    w?.document.write(`
      <html><head><title>Balanço Financeiro - ${nomeMes}</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #333; background: #fff; font-size: 10pt; margin: 0; padding: 0; }
        .header { text-align: center; border-bottom: 2px solid #008080; padding-bottom: 5px; margin-bottom: 15px; }
        .header h1 { font-size: 22px; color: #008080; margin: 0; }
        .resumo { display: flex; justify-content: space-between; margin: 20px 0; background: #f9f9f9; padding: 15px; border-radius: 8px; border: 1px solid #ddd; }
        .box { text-align: center; width: 30%; }
        .box h3 { font-size: 12px; color: #666; margin-bottom: 5px; }
        .box h2 { font-size: 22px; margin: 0; }
        .receita h2 { color: #008000; }
        .despesa h2 { color: #cc0000; }
        .lucro h2 { color: ${lucro >= 0 ? '#008000' : '#cc0000'}; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { background: #eee; padding: 8px; text-align: left; font-size: 10pt; }
        td { padding: 6px; border-bottom: 1px solid #ddd; font-size: 9pt; }
      </style></head><body>
        <div class="header"><h1>CT OKINAWA</h1><p>Balanço Financeiro - ${nomeMes}</p></div>
        <div class="resumo">
          <div class="box receita"><h3>Receitas (Líquido CT)</h3><h2>R$ ${balanco.receitas.toFixed(2)}</h2></div>
          <div class="box despesa"><h3>Despesas</h3><h2>R$ ${balanco.despesas.toFixed(2)}</h2></div>
          <div class="box lucro"><h3>Resultado Líquido</h3><h2>R$ ${lucro.toFixed(2)}</h2></div>
        </div>
        <h3>Detalhamento de Receitas (Bruto)</h3>
        <table>
          <thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th>Valor</th></tr></thead>
          <tbody>
            ${balanco.detalheReceitas.map((r: any) => `<tr><td>${new Date(r.data).toLocaleDateString()}</td><td>${r.nome || r.alunos?.nome || '---'}</td><td style="text-transform: capitalize">${r.tipo}</td><td>R$ ${Number(r.valor).toFixed(2)}</td></tr>`).join('')}
          </tbody>
        </table>
        <h3>Detalhamento de Despesas</h3>
        <table>
          <thead><tr><th>Data Pgto</th><th>Descrição</th><th>Categoria</th><th>Valor</th></tr></thead>
          <tbody>
            ${balanco.detalheDespesas.map((d: any) => `<tr><td>${new Date(d.data_pagamento + "T12:00:00").toLocaleDateString()}</td><td>${d.descricao}</td><td>${d.categoria}</td><td>R$ ${Number(d.valor).toFixed(2)}</td></tr>`).join('')}
          </tbody>
        </table>
        <script>window.onload = () => { window.print(); window.close(); }</script>
      </body></html>
    `)
    w?.document.close()
  }

  // --- FUNÇÕES DE PRESENÇA E TURMAS ---
  async function carregarPresencas() {
    setLoadingPres(true)
    let query = supabase.from("presencas").select("*, alunos(nome), turmas(nome)").order("data", { ascending: false })
    if (filtroTurmaPresenca) query = query.eq("turma_id", filtroTurmaPresenca)
    if (dataInicioPres) query = query.gte("data", dataInicioPres)
    if (dataFimPres) query = query.lte("data", dataFimPres)
    const { data } = await query
    const lista = (data || []).map(p => {
      let alunoNome = "?"
      if (p.alunos) {
        if (Array.isArray(p.alunos) && p.alunos.length > 0) alunoNome = p.alunos[0]?.nome || "?"
        else if (typeof p.alunos === "object") alunoNome = (p.alunos as any).nome || "?"
      }
      let turmaNome = "?"
      if (p.turmas) {
        if (Array.isArray(p.turmas) && p.turmas.length > 0) turmaNome = p.turmas[0]?.nome || "?"
        else if (typeof p.turmas === "object") turmaNome = (p.turmas as any).nome || "?"
      }
      return { id: p.id, aluno_nome: alunoNome, turma_nome: turmaNome, data: p.data, status: p.status }
    })
    setPresencas(lista)
    setLoadingPres(false)
  }

  async function excluirPresenca(id: string) {
    if (!confirm("Excluir esta presença?")) return
    await supabase.from("presencas").delete().eq("id", id)
    carregarPresencas()
  }

  async function editarPresenca(id: string, novoStatus: string) {
    await supabase.from("presencas").update({ status: novoStatus }).eq("id", id)
    carregarPresencas()
  }

  function imprimirPresencas() {
    const w = window.open("", "", "width=800,height=600")
    w?.document.write(`<html><head><title>Relatório de Presenças</title><style>table,th,td{border:1px solid #ccc;border-collapse:collapse;padding:8px}</style></head><body>
    <h1>CT OKINAWA</h1><h2>Relatório de Presenças</h2><p>Período: ${dataInicioPres || "início"} a ${dataFimPres || "fim"}</p>
    <table><thead><tr><th>Aluno</th><th>Turma</th><th>Data</th><th>Status</th></tr></thead><tbody>
    ${presencas.map(p => `<tr><td>${p.aluno_nome}</td><td>${p.turma_nome}</td><td>${new Date(p.data).toLocaleDateString()}</td><td>${p.status}</td></tr>`).join('')}
    </tbody></table>
    <script>window.onload=()=>window.print()</script>
    </body></html>`)
    w?.document.close()
  }

  async function carregarModalidadesTurmas() {
    let query = supabase.from("turmas").select("*, modalidades(*)").eq("status", "ativo")
    if (modalidadeSelecionada) query = query.eq("modalidade_id", modalidadeSelecionada)
    const { data } = await query
    setTurmas(data || [])
  }

  async function carregarAlunosPorTurma() {
    if (!turmaSelecionada) return
    const { data: matriculas } = await supabase.from("matriculas").select("alunos(id, nome, cpf, status)").eq("turma_id", turmaSelecionada).eq("status", "ativo")
    const alunos = matriculas?.map(m => {
      const a = m.alunos
      if (Array.isArray(a) && a.length > 0) return a[0]
      return a
    }).filter(Boolean) || []
    setAlunosTurma(alunos)
  }

  function getModalidadeNome(turma: any): string {
    if (!turma.modalidades) return "?"
    if (Array.isArray(turma.modalidades)) return turma.modalidades[0]?.nome || "?"
    return turma.modalidades.nome || "?"
  }

  // --- LÓGICA NOVA DE PARCEIROS ---
  async function carregarRelatorioParceiro() {
    setLoadingParceiro(true)
    const { data: repassesData } = await supabase
      .from("repasses_parceiro")
      .select(`
        id, mensalidade_id, valor_repasse, status, data_repasse,
        mensalidades (
          valor, data_pagamento, vencimento,
          alunos ( nome )
        )
      `)
      .eq("parceiro_id", parceiroSelecionado)
      .gte("created_at", `${dataInicioParceiro}T00:00:00`)
      .lte("created_at", `${dataFimParceiro}T23:59:59`)
      .order("created_at", { ascending: false })

    const lista = repassesData || []
    setRepasses(lista)

    const pendente = lista.filter(r => r.status === "pendente").reduce((acc, r) => acc + Number(r.valor_repasse), 0)
    const pago = lista.filter(r => r.status === "pago").reduce((acc, r) => acc + Number(r.valor_repasse), 0)

    setTotalPendenteParceiro(pendente)
    setTotalPagoParceiro(pago)
    setLoadingParceiro(false)
  }

  async function darBaixaRepasse(id: string) {
    if (!confirm("Confirmar que o PIX para o parceiro já foi realizado?")) return
    await supabase.from("repasses_parceiro").update({ 
      status: "pago", 
      data_repasse: new Date().toISOString() 
    }).eq("id", id)
    carregarRelatorioParceiro()
  }

  async function carregarVendasParceiro() {
    setLoadingVendas(true)
    const { data: vendas } = await supabase.from("caixa").select("*").eq("tipo", "venda").eq("parceiro_id", parceiroSelecionado).eq("cancelado", false).gte("data", `${dataInicioParceiro}T00:00:00`).lte("data", `${dataFimParceiro}T23:59:59`)
    
    const lista = (vendas || []).map(v => ({ id: v.id, produto: v.descricao || v.nome || "Produto", valor: Number(v.valor), data: v.data }))
    const total = lista.reduce((acc, v) => acc + v.valor, 0)
    
    setVendasParceiro(lista)
    setTotalVendasParceiro(total)
    setLoadingVendas(false)
  }

  function imprimirRelatorioParceiro() {
    const parceiro = parceiros.find(p => p.id === parceiroSelecionado)
    if (!parceiro) return

    const dataInicioFormatada = new Date(dataInicioParceiro + "T12:00:00").toLocaleDateString('pt-BR')
    const dataFimFormatada = new Date(dataFimParceiro + "T12:00:00").toLocaleDateString('pt-BR')
    const totalGeral = totalPendenteParceiro + totalPagoParceiro

    const w = window.open("", "", "width=900,height=800")
    w?.document.write(`
      <html><head><title>Relatório de Repasses - Parceiro</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #333; background: #fff; font-size: 10pt; margin: 0; padding: 0; }
        .header { text-align: center; border-bottom: 2px solid #059669; padding-bottom: 5px; margin-bottom: 15px; }
        .header h1 { font-size: 22px; color: #059669; margin: 0; }
        .header p { font-size: 11px; color: #666; margin: 3px 0 0 0; }
        .section-title { font-size: 13px; font-weight: bold; color: #059669; margin: 15px 0 10px 0; text-transform: uppercase; border-bottom: 1px solid #eee; padding-bottom: 3px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th { background: #f5f5f5; color: #333; padding: 6px; text-align: left; font-size: 9pt; border-bottom: 2px solid #ccc; }
        td { padding: 6px; border-bottom: 1px solid #eee; font-size: 9pt; }
        .total-table { font-weight: bold; text-align: right; font-size: 11pt; margin-bottom: 20px; page-break-inside: avoid; }
        .total-table span { color: #059669; }
        .recibo-box { border: 1px solid #059669; padding: 15px; border-radius: 5px; margin-top: 20px; background: #f0fdf4; page-break-inside: avoid; }
        .recibo-text { line-height: 1.5; text-align: justify; font-size: 10pt; margin-bottom: 10px; }
        .recibo-valor { font-size: 15px; font-weight: bold; text-align: center; margin: 10px 0; border-top: 1px dashed #ccc; border-bottom: 1px dashed #ccc; padding: 8px 0; }
        .assinaturas { display: flex; justify-content: space-between; margin-top: 40px; page-break-inside: avoid; }
        .assinatura-linha { text-align: center; width: 45%; }
        .linha { border-top: 1px solid #000; margin-bottom: 5px; }
        @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      </style>
      </head><body>
        <div class="header"><h1>CT OKINAWA</h1><p>Relatório de Repasses de Mensalidades</p></div>
        <div class="section-title">1. Detalhamento Financeiro</div>
        <p><strong>Parceiro:</strong> ${parceiro.nome_completo} | <strong>Regra:</strong> ${parceiro.percentual_parceiro}% Parceiro / ${100 - parceiro.percentual_parceiro}% CT</p>
        <p><strong>Período:</strong> ${dataInicioFormatada} a ${dataFimFormatada}</p>
        <table>
          <thead><tr><th>Data Pgto</th><th>Aluno</th><th>Valor Mensalidade</th><th>Repasse (${parceiro.percentual_parceiro}%)</th><th>Status</th></tr></thead>
          <tbody>
            ${repasses.map(r => `
              <tr>
                <td>${new Date(r.mensalidades?.data_pagamento).toLocaleDateString()}</td>
                <td>${r.mensalidades?.alunos?.nome}</td>
                <td>R$ ${Number(r.mensalidades?.valor).toFixed(2)}</td>
                <td>R$ ${Number(r.valor_repasse).toFixed(2)}</td>
                <td style="color: ${r.status === 'pago' ? 'green' : 'red'}; font-weight: bold;">${r.status.toUpperCase()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div class="total-table">
          Total Pendente: <span style="color: #cc0000">R$ ${totalPendenteParceiro.toFixed(2).replace('.', ',')}</span><br/>
          Total Pago: <span>R$ ${totalPagoParceiro.toFixed(2).replace('.', ',')}</span><br/>
          Total Geral: R$ ${totalGeral.toFixed(2).replace('.', ',')}
        </div>

        <div class="section-title">2. Recibo de Repasse (Apenas se já pago)</div>
        <div class="recibo-box">
          <div class="recibo-text">Eu, <strong>${parceiro.nome_completo}</strong>, declaro para os devidos fins que recebi do <strong>CENTRO DE TREINAMENTO OKINAWA – CT OKINAWA</strong> a quantia de <strong>R$ ${totalPagoParceiro.toFixed(2).replace('.', ',')}</strong> referente aos repasses financeiros dos alunos da minha carteira no período supracitado.</div>
          <div class="recibo-text" style="font-size: 9pt; color: #555;">Para clareza e comprovação, assino o presente recibo.</div>
        </div>
        
        <div class="assinaturas">
          <div class="assinatura-linha"><div class="linha"></div><p><strong>${parceiro.nome_completo}</strong></p><p style="font-size: 9px; color: #666;">Parceiro(a)</p></div>
          <div class="assinatura-linha"><div class="linha"></div><p><strong>CT OKINAWA</strong></p><p style="font-size: 9px; color: #666;">Coordenação</p></div>
        </div>
        <script>window.onload = () => { setTimeout(() => { window.print(); setTimeout(() => window.close(), 500); }, 300); }</script>
      </body></html>
    `)
    w?.document.close()
  }

  // --- INADIMPLENTES (OPÇÃO B) ---
  async function carregarInadimplentes() {
    setLoadingInadimplentes(true)
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const hojeStr = hoje.toLocaleDateString('en-CA')

    const { data: mensalidades } = await supabase
      .from("mensalidades")
      .select("*, alunos(nome, whatsapp)")
      .eq("status", "pendente")
      .lt("vencimento", hojeStr)
      .order("vencimento")

    const lista = (mensalidades || []).map(m => {
      const vencimentoStr = String(m.vencimento).split("T")[0]
      const vencimento = new Date(vencimentoStr + "T12:00:00")
      const hojeMeiaNoite = new Date(hojeStr + "T12:00:00")
      const diffEmDias = Math.round((hojeMeiaNoite.getTime() - vencimento.getTime()) / (1000 * 60 * 60 * 24))
      
      return {
        id: m.aluno_id,
        nome: m.alunos?.nome || "?",
        whatsapp: m.alunos?.whatsapp || "",
        vencimento: vencimentoStr,
        valor: Number(m.valor),
        dias_atraso: diffEmDias
      }
    })

    const agrupado = lista.reduce((acc, atual) => {
      const existente = acc.find((i: any) => i.id === atual.id)
      if (existente) {
        existente.valor += atual.valor
        if (atual.dias_atraso > existente.dias_atraso) existente.dias_atraso = atual.dias_atraso
        if (atual.vencimento < existente.vencimento) existente.vencimento = atual.vencimento
      } else {
        acc.push(atual)
      }
      return acc
    }, [] as Inadimplente[])

    agrupado.sort((a, b) => b.dias_atraso - a.dias_atraso)
    setInadimplentes(agrupado)
    setLoadingInadimplentes(false)
  }

  function enviarCobrancaWhatsApp(nome: string, whatsapp: string, valor: number, diasAtraso: number) {
    if (!whatsapp) return alert("Aluno sem WhatsApp cadastrado.")
    const numeroLimpo = whatsapp.replace(/\D/g, "")
    const mensagem = `Olá, *${nome}*! Tudo bem? Passando para lembrar que sua mensalidade no *CT Okinawa* está em atraso há *${diasAtraso} dias*, no valor de *R$ ${valor.toFixed(2).replace('.', ',')}*. Por favor, entre em contato para regularizar. Obrigado! 🙏`
    const url = `https://wa.me/55${numeroLimpo}?text=${encodeURIComponent(mensagem)}`
    window.open(url, "_blank")
  }

  return (
    <AdminGuard>
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Central de Relatórios</h1>
        
        <div className="flex gap-2 mb-6 border-b overflow-x-auto pb-2">
          <button className={`px-4 py-2 whitespace-nowrap font-medium ${aba === "professores" ? "bg-red-600 text-white rounded-t" : "text-gray-600 hover:bg-gray-100 rounded-t"}`} onClick={() => setAba("professores")}>Professores</button>
          <button className={`px-4 py-2 whitespace-nowrap font-medium ${aba === "saude" ? "bg-teal-600 text-white rounded-t" : "text-gray-600 hover:bg-gray-100 rounded-t"}`} onClick={() => setAba("saude")}>Saúde</button>
          <button className={`px-4 py-2 whitespace-nowrap font-medium ${aba === "presenca" ? "bg-red-600 text-white rounded-t" : "text-gray-600 hover:bg-gray-100 rounded-t"}`} onClick={() => setAba("presenca")}>Presença</button>
          <button className={`px-4 py-2 whitespace-nowrap font-medium ${aba === "turmas" ? "bg-red-600 text-white rounded-t" : "text-gray-600 hover:bg-gray-100 rounded-t"}`} onClick={() => setAba("turmas")}>Turmas</button>
          <button className={`px-4 py-2 whitespace-nowrap font-medium ${aba === "parceiros" ? "bg-green-600 text-white rounded-t" : "text-gray-600 hover:bg-gray-100 rounded-t"}`} onClick={() => setAba("parceiros")}>Parceiros</button>
          <button className={`px-4 py-2 whitespace-nowrap font-medium flex items-center gap-1 ${aba === "inadimplentes" ? "bg-orange-500 text-white rounded-t" : "text-gray-600 hover:bg-gray-100 rounded-t"}`} onClick={() => setAba("inadimplentes")}><AlertTriangle size={16}/> Inadimplentes</button>
          <button className={`px-4 py-2 whitespace-nowrap font-bold flex items-center gap-1 ${aba === "balanco" ? "bg-teal-600 text-white rounded-t" : "text-gray-600 hover:bg-gray-100 rounded-t"}`} onClick={() => setAba("balanco")}><BarChart3 size={16}/> Balanço</button>
        </div>

        {aba === "inadimplentes" && (
          <div className="bg-white p-4 rounded-xl shadow">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2"><AlertTriangle className="text-orange-500"/> Alunos em Atraso</h2>
              <button onClick={carregarInadimplentes} className="text-sm bg-gray-100 px-3 py-1 rounded font-medium hover:bg-gray-200 flex items-center gap-1">
                <RefreshCw size={14}/> Atualizar Lista
              </button>
            </div>

            {loadingInadimplentes ? (
              <p className="text-center py-10">Buscando inadimplentes...</p>
            ) : inadimplentes.length === 0 ? (
              <p className="text-center py-8 text-green-600 font-bold">🎉 Nenhum aluno inadimplente no momento!</p>
            ) : (
              <>
                <div className="bg-orange-50 border border-orange-200 p-3 rounded-lg mb-4 text-sm text-orange-800">
                  <b>Total:</b> {inadimplentes.length} aluno(s) em atraso somando <b>R$ {inadimplentes.reduce((acc, i) => acc + i.valor, 0).toFixed(2)}</b>.
                </div>
                <div className="overflow-auto">
                  <table className="w-full border-collapse">
                    <thead className="bg-gray-100 text-left">
                      <tr>
                        <th className="p-3 border-b">Aluno</th>
                        <th className="p-3 border-b">WhatsApp</th>
                        <th className="p-3 border-b">Vencimento Mais Antigo</th>
                        <th className="p-3 border-b">Dias em Atraso</th>
                        <th className="p-3 border-b">Valor Devido</th>
                        <th className="p-3 border-b">Ação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inadimplentes.map(i => (
                        <tr key={i.id} className="hover:bg-gray-50 border-b">
                          <td className="p-3 font-semibold text-gray-800">{i.nome}</td>
                          <td className="p-3 text-gray-600">{i.whatsapp || "-"}</td>
                          <td className="p-3">{new Date(i.vencimento + "T12:00:00").toLocaleDateString()}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${i.dias_atraso > 30 ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                              {i.dias_atraso} dias
                            </span>
                          </td>
                          <td className="p-3 font-bold text-red-600">R$ {i.valor.toFixed(2)}</td>
                          <td className="p-3">
                            <button 
                              onClick={() => enviarCobrancaWhatsApp(i.nome, i.whatsapp, i.valor, i.dias_atraso)} 
                              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm font-medium flex items-center gap-1"
                            >
                              <MessageCircle size={14}/> Cobrar no WhatsApp
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {aba === "balanco" && (
          <div className="bg-white p-4 rounded-xl shadow">
            <div className="flex justify-between items-center mb-6 bg-gray-50 p-3 rounded border">
              <div>
                <label className="text-sm font-bold text-gray-600 mr-2">Selecione o Mês:</label>
                <input type="month" className="p-2 border rounded" value={mesBalanco} onChange={e => setMesBalanco(e.target.value)} />
              </div>
              <button onClick={imprimirBalanco} className="bg-teal-600 text-white px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-teal-700">
                <Printer size={18}/> Imprimir Relatório (PDF)
              </button>
            </div>

            {loadingBalanco ? <p className="text-center py-10">Calculando...</p> : (
              <>
                <div className="grid md:grid-cols-3 gap-4 mb-8">
                  <div className="bg-green-50 border border-green-200 p-4 rounded-xl text-center">
                    <p className="text-sm font-bold text-green-700 uppercase">Receitas (Líquido CT)</p>
                    <p className="text-3xl font-bold text-green-600 mt-2">R$ {balanco.receitas.toFixed(2)}</p>
                  </div>
                  <div className="bg-red-50 border border-red-200 p-4 rounded-xl text-center">
                    <p className="text-sm font-bold text-red-700 uppercase">Despesas (Saídas)</p>
                    <p className="text-3xl font-bold text-red-600 mt-2">R$ {balanco.despesas.toFixed(2)}</p>
                  </div>
                  <div className={`${balanco.receitas - balanco.despesas >= 0 ? 'bg-teal-50 border-teal-200' : 'bg-orange-50 border-orange-200'} border p-4 rounded-xl text-center`}>
                    <p className="text-sm font-bold text-gray-700 uppercase">Resultado Líquido</p>
                    <p className={`text-3xl font-bold mt-2 ${balanco.receitas - balanco.despesas >= 0 ? 'text-teal-600' : 'text-orange-600'}`}>
                      R$ {(balanco.receitas - balanco.despesas).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-bold text-green-700 border-b pb-2 mb-2">Últimas Receitas (Bruto)</h3>
                    <div className="max-h-60 overflow-y-auto text-sm">
                      {balanco.detalheReceitas.slice(0, 10).map((r, i) => (
                        <div key={i} className="flex justify-between p-2 border-b">
                          <span>{new Date(r.data).toLocaleDateString()} - {r.nome || 'Caixa'}</span>
                          <span className="text-green-600 font-bold">+ R$ {Number(r.valor).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-red-700 border-b pb-2 mb-2">Últimas Despesas</h3>
                    <div className="max-h-60 overflow-y-auto text-sm">
                      {balanco.detalheDespesas.slice(0, 10).map((d, i) => (
                        <div key={i} className="flex justify-between p-2 border-b">
                          <span>{new Date(d.data_pagamento + "T12:00:00").toLocaleDateString()} - {d.descricao}</span>
                          <span className="text-red-600 font-bold">- R$ {Number(d.valor).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {aba === "saude" && (
          <div className="bg-white p-4 rounded-xl shadow">
            <div className="grid md:grid-cols-3 gap-4 mb-4">
              <select className="p-2 border rounded" value={profSaudeSelecionado} onChange={e => setProfSaudeSelecionado(e.target.value)}>
                <option value="">Selecione o profissional...</option>
                {profissionaisSaude.map(p => <option key={p.id} value={p.id}>{p.nome} ({p.especialidade})</option>)}
              </select>
              <input type="date" className="p-2 border rounded" value={dataInicioSaude} onChange={e => setDataInicioSaude(e.target.value)} />
              <input type="date" className="p-2 border rounded" value={dataFimSaude} onChange={e => setDataFimSaude(e.target.value)} />
            </div>
            {loadingSaude && <p>Carregando...</p>}
            {!loadingSaude && atendimentosSaude.length === 0 && profSaudeSelecionado && dataInicioSaude && dataFimSaude && <p className="text-gray-500">Nenhum atendimento pago no período.</p>}
            
            {atendimentosSaude.length > 0 && (
              <>
                <div className="overflow-auto">
                  <table className="w-full border">
                    <thead className="bg-gray-100">
                      <tr><th className="p-2">Paciente</th><th>Data</th><th>Procedimento</th><th>Valor</th></tr>
                    </thead>
                    <tbody>
                      {atendimentosSaude.map(a => (
                        <tr key={a.id}>
                          <td className="p-2">{a.paciente_nome}</td><td className="p-2">{new Date(a.data).toLocaleDateString()}</td><td className="p-2">{a.servico_nome}</td><td className="p-2">R$ {a.valor.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex justify-between items-center bg-gray-50 p-3 rounded border">
                  <p className="font-bold text-lg">Total Faturado: R$ {totalFaturadoSaude.toFixed(2)}</p>
                  <button onClick={imprimirRelatorioSaude} className="bg-teal-600 text-white px-4 py-2 rounded font-bold hover:bg-teal-700 transition">Imprimir Recibo e Relatório</button>
                </div>
              </>
            )}
          </div>
        )}

        {aba === "professores" && (
          <div className="bg-white p-4 rounded-xl shadow">
             <div className="grid md:grid-cols-3 gap-4 mb-4">
              <select className="p-2 border rounded" value={professorSelecionado} onChange={e => setProfessorSelecionado(e.target.value)}>
                <option value="">Selecione o professor</option>
                {professores.map(p => <option key={p.id} value={p.id}>{p.nome} (Comissão {p.comissao}%)</option>)}
              </select>
              <input type="date" className="p-2 border rounded" value={dataInicioProf} onChange={e => setDataInicioProf(e.target.value)} />
              <input type="date" className="p-2 border rounded" value={dataFimProf} onChange={e => setDataFimProf(e.target.value)} />
            </div>
            {loadingProf && <p>Carregando...</p>}
            {!loadingProf && movimentacoesProf.length === 0 && professorSelecionado && dataInicioProf && dataFimProf && <p className="text-gray-500">Nenhuma movimentação paga no período.</p>}
            {movimentacoesProf.length > 0 && (
              <>
                <div className="overflow-auto">
                  <table className="w-full border">
                    <thead className="bg-gray-100">
                      <tr><th className="p-2">Aluno</th><th>Turma</th><th>Data</th><th>Tipo</th><th>Valor Base</th><th>Comissão</th></tr>
                    </thead>
                    <tbody>
                      {movimentacoesProf.map(m => (
                        <tr key={m.id}>
                          <td className="p-2">{m.aluno_nome}</td><td className="p-2">{m.turma_nome}</td><td className="p-2">{new Date(m.data).toLocaleDateString()}</td><td className="p-2">{m.tipo === "matricula" ? "Matrícula" : "Mensalidade"}</td><td className="p-2">R$ {m.valor_base.toFixed(2)}</td><td className="p-2">R$ {m.valor_comissao.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex justify-between items-center bg-gray-50 p-3 rounded border">
                  <p className="font-bold text-lg">Total Comissão: R$ {totalComissaoProf.toFixed(2)}</p>
                  <button onClick={imprimirRelatorioProfessor} className="bg-red-600 text-white px-4 py-2 rounded font-bold hover:bg-red-700 transition">Imprimir Relatório e Recibo</button>
                </div>
              </>
            )}
          </div>
        )}

        {aba === "presenca" && (
          <div className="bg-white p-4 rounded-xl shadow">
            <div className="grid md:grid-cols-4 gap-4 mb-4">
              <select className="p-2 border rounded" value={filtroTurmaPresenca} onChange={e => setFiltroTurmaPresenca(e.target.value)}>
                <option value="">Todas as turmas</option>
                {turmasList.map(t => <option key={t.id} value={t.id}>{t.nome} ({getModalidadeNome(t)})</option>)}
              </select>
              <input type="date" className="p-2 border rounded" value={dataInicioPres} onChange={e => setDataInicioPres(e.target.value)} />
              <input type="date" className="p-2 border rounded" value={dataFimPres} onChange={e => setDataFimPres(e.target.value)} />
              <button onClick={carregarPresencas} className="bg-blue-500 text-white p-2 rounded">Filtrar</button>
              <button onClick={imprimirPresencas} className="bg-green-600 text-white p-2 rounded">Imprimir</button>
            </div>
            {loadingPres && <p>Carregando...</p>}
            <div className="overflow-auto">
              <table className="w-full border">
                <thead className="bg-gray-100"><tr><th>Aluno</th><th>Turma</th><th>Data</th><th>Status</th><th>Ações</th></tr></thead>
                <tbody>
                  {presencas.map(p => (
                    <tr key={p.id}>
                      <td className="p-2">{p.aluno_nome}</td><td className="p-2">{p.turma_nome}</td><td className="p-2">{new Date(p.data).toLocaleDateString()}</td>
                      <td className="p-2"><select value={p.status} onChange={e => editarPresenca(p.id, e.target.value)} className="border rounded p-1"><option value="presente">Presente</option><option value="ausente">Ausente</option></select></td>
                      <td className="p-2"><button onClick={() => excluirPresenca(p.id)} className="bg-red-500 text-white px-2 py-1 rounded text-sm">Excluir</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {aba === "turmas" && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-4 rounded-xl shadow">
              <h3 className="font-bold mb-2">Modalidades</h3>
              {modalidades.map(mod => <button key={mod.id} onClick={() => setModalidadeSelecionada(mod.id)} className={`block w-full text-left p-2 rounded ${modalidadeSelecionada === mod.id ? "bg-red-600 text-white" : "bg-gray-100"}`}>{mod.nome}</button>)}
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <h3 className="font-bold mb-2">Turmas</h3>
              {turmas.filter(t => t.modalidade_id === modalidadeSelecionada).map(turma => <button key={turma.id} onClick={() => setTurmaSelecionada(turma.id)} className={`block w-full text-left p-2 rounded ${turmaSelecionada === turma.id ? "bg-red-600 text-white" : "bg-gray-100"}`}>{turma.nome}</button>)}
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <h3 className="font-bold mb-2">Alunos - {turmas.find(t => t.id === turmaSelecionada)?.nome || ""}</h3>
              {alunosTurma.length === 0 ? <p className="text-gray-500">Nenhum aluno matriculado.</p> : <ul className="list-disc pl-5">{alunosTurma.map(aluno => <li key={aluno.id}>{aluno.nome} - {aluno.cpf} ({aluno.status})</li>)}</ul>}
            </div>
          </div>
        )}

        {aba === "parceiros" && (
          <div className="bg-white p-4 rounded-xl shadow">
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <select className="p-2 border rounded" value={parceiroSelecionado} onChange={e => setParceiroSelecionado(e.target.value)}>
                <option value="">Selecione o parceiro</option>
                {parceiros.map(p => <option key={p.id} value={p.id}>{p.nome_completo} ({p.percentual_parceiro}%)</option>)}
              </select>
              <input type="date" className="p-2 border rounded" value={dataInicioParceiro} onChange={e => setDataInicioParceiro(e.target.value)} />
              <input type="date" className="p-2 border rounded" value={dataFimParceiro} onChange={e => setDataFimParceiro(e.target.value)} />
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-4 border-b pb-2">
                <Users size={20} className="text-green-600"/> Repasses de Mensalidades
              </h3>

              {loadingParceiro ? (
                <p className="text-center py-10"><RefreshCw className="animate-spin inline mr-2"/> Carregando repasses...</p>
              ) : (
                <>
                  {!parceiroSelecionado || !dataInicioParceiro || !dataFimParceiro ? (
                    <p className="text-gray-500 text-center py-8 bg-gray-50 rounded border border-dashed">Selecione o parceiro e o período para visualizar.</p>
                  ) : repasses.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">Nenhuma mensalidade de parceiro paga no período.</p>
                  ) : (
                    <>
                      <div className="grid md:grid-cols-2 gap-4 mb-6">
                        <div className="bg-red-50 border border-red-200 p-4 rounded-xl text-center">
                          <p className="text-sm font-bold text-red-700 uppercase">Mensalidades Pendentes de Repasse</p>
                          <p className="text-3xl font-bold text-red-600 mt-2">R$ {totalPendenteParceiro.toFixed(2)}</p>
                        </div>
                        <div className="bg-green-50 border border-green-200 p-4 rounded-xl text-center">
                          <p className="text-sm font-bold text-green-700 uppercase">Mensalidades Já Repassadas</p>
                          <p className="text-3xl font-bold text-green-600 mt-2">R$ {totalPagoParceiro.toFixed(2)}</p>
                        </div>
                      </div>

                      <div className="overflow-auto mb-4">
                        <table className="w-full border">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="p-2 text-left">Data Pgto</th>
                              <th className="p-2 text-left">Aluno</th>
                              <th className="p-2 text-left">Mensalidade</th>
                              <th className="p-2 text-left">Repasse</th>
                              <th className="p-2 text-left">Status</th>
                              <th className="p-2 text-left">Ação</th>
                            </tr>
                          </thead>
                          <tbody>
                            {repasses.map(r => (
                              <tr key={r.id} className="border-t hover:bg-gray-50">
                                <td className="p-2">{new Date(r.mensalidades?.data_pagamento).toLocaleDateString()}</td>
                                <td className="p-2">{r.mensalidades?.alunos?.nome || "Aluno Removido"}</td>
                                <td className="p-2">R$ {Number(r.mensalidades?.valor || 0).toFixed(2)}</td>
                                <td className="p-2 font-bold text-green-700">R$ {Number(r.valor_repasse).toFixed(2)}</td>
                                <td className="p-2">
                                  <span className={`px-2 py-1 rounded text-xs font-bold ${r.status === 'pago' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                    {r.status.toUpperCase()}
                                  </span>
                                  {r.data_repasse && <span className="block text-[10px] text-gray-500 mt-1">Pago em: {new Date(r.data_repasse).toLocaleDateString()}</span>}
                                </td>
                                <td className="p-2">
                                  {r.status === 'pendente' && (
                                    <button onClick={() => darBaixaRepasse(r.id)} className="bg-green-600 text-white px-3 py-1 rounded text-xs font-bold flex items-center gap-1 hover:bg-green-700">
                                      <CheckCircle size={14}/> Dar Baixa
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            <div className="mb-4">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-4 border-b pb-2">
                <ShoppingCart size={20} className="text-blue-600"/> Vendas de Produtos (Loja)
              </h3>

              {loadingVendas ? (
                <p className="text-center py-10"><RefreshCw className="animate-spin inline mr-2"/> Carregando vendas...</p>
              ) : (
                <>
                  {!parceiroSelecionado || !dataInicioParceiro || !dataFimParceiro ? null : vendasParceiro.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">Nenhuma venda de produto no período.</p>
                  ) : (
                    <>
                      <div className="overflow-auto mb-4">
                        <table className="w-full border">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="p-2 text-left">Produto</th>
                              <th className="p-2 text-left">Valor</th>
                              <th className="p-2 text-left">Data</th>
                            </tr>
                          </thead>
                          <tbody>
                            {vendasParceiro.map(v => (
                              <tr key={v.id} className="border-t">
                                <td className="p-2">{v.produto}</td>
                                <td className="p-2">R$ {v.valor.toFixed(2)}</td>
                                <td className="p-2">{new Date(v.data).toLocaleDateString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="flex justify-end">
                        <p className="font-bold text-lg text-gray-800">Total Vendas: R$ {totalVendasParceiro.toFixed(2)}</p>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            {(repasses.length > 0 || vendasParceiro.length > 0) && (
              <div className="mt-6 flex justify-between items-center bg-gray-50 p-3 rounded border">
                <p className="font-bold text-lg text-gray-800">Total Geral a Repassar: R$ {(totalPendenteParceiro + totalPagoParceiro).toFixed(2)}</p>
                <button onClick={imprimirRelatorioParceiro} className="bg-green-600 text-white px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-green-700 transition">
                  <Printer size={18}/> Imprimir Relatório de Mensalidades
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminGuard>
  )
}