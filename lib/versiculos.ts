// lib/versiculos.ts
export const versiculos = [
  {
    texto: "Confie no Senhor de todo o seu coração e não se apoie em seu próprio entendimento.",
    referencia: "Provérbios 3:5",
    reflexao: "Hoje, lembre-se de que vocês não estão sozinhos na missão de transformar vidas. Soltem o controle, confiem no plano maior e deixem que a sabedoria guie cada decisão no tatame e fora dele. A força de uma equipe vem da confiança mútua."
  },
  {
    texto: "Tudo posso naquele que me fortalece.",
    referencia: "Filipenses 4:13",
    reflexao: "Os desafios do dia a dia, as turmas cheias e as lutas pessoais de cada aluno são superáveis. A força que vocês precisam não vem do cansaço, mas da fonte inesgotável de energia divina. Vistam essa armadura e façam a diferença."
  },
  {
    texto: "O Senhor é o meu pastor; nada me faltará.",
    referencia: "Salmos 23:1",
    reflexao: "Que a paz dessa promessa invada o CT Okinawa hoje. Mesmo com as contas, as matrículas e a correria, existe um cuidado que supre todas as necessidades. Caminhem com a certeza de que o essencial nunca faltará."
  },
  {
    texto: "Se Deus é por nós, quem será contra nós?",
    referencia: "Romanos 8:31",
    reflexao: "Nenhum obstáculo, nenhuma crítica ou dia difícil é maior que a proteção divina. Vocês são maiores do que imaginam. Avancem com coragem, pois a vitória já foi garantida por Aquele que está ao lado da equipe."
  },
  {
    texto: "O amor é paciente, o amor é bondoso. Não inveja, não se vangloria, não se orgulha.",
    referencia: "1 Coríntios 13:4",
    reflexao: "No trato com os alunos, com os pais e entre a própria equipe, que o amor seja a regra principal. Sejam pacientes com quem está começando, bondosos com quem erra e humildes com as conquistas. O tatame é um reflexo do nosso coração."
  },
  {
    texto: "Buscai primeiro o Reino de Deus e a sua justiça, e todas essas coisas vos serão acrescentadas.",
    referencia: "Mateus 6:33",
    reflexao: "Antes de buscarem resultados, metas ou crescimento, busquem fazer o bem. O sucesso financeiro e o respeito são consequências de um trabalho íntegro e justo. Coloquem a prioridade certa e o resto será uma consequência natural."
  },
  {
    texto: "Sede fortes e corajosos, não temais, nem vos espanteis, porque o Senhor vosso Deus vai convosco.",
    referencia: "Deuteronômio 31:6",
    reflexao: "Coragem não é ausência de medo, mas saber que não se está sozinho. Como guerreiros do dia a dia, vocês estão preparados para enfrentar os desafios com a certeza da vitória. Levantem a cabeça e sigam em frente."
  },
  {
    texto: "Com Deus faremos proezas; ele mesmo calcará os nossos adversários.",
    referencia: "Salmos 60:12",
    reflexao: "O CT Okinawa tem o potencial de fazer história. Com união e fé, vocês podem ultrapassar qualquer limite. Sonhem grande, trabalhem com propósito e celebrem as vitórias juntos, pois nada é impossível para quem tem essa aliança."
  },
  {
    texto: "Toda a Escritura é inspirada por Deus e útil para ensinar, para repreender, para corrigir e para instruir na justiça.",
    referencia: "2 Timóteo 3:16",
    reflexao: "Que a sabedoria guie cada palavra e atitude dentro do CT. Ensinar vai além das técnicas de luta; é transmitir valores de respeito, disciplina e cidadania. Vocês são mestres e exemplos para uma nova geração."
  },
  {
    texto: "Orando sem cessar.",
    referencia: "1 Tessalonicenses 5:17",
    reflexao: "Que a oração seja o ar que vocês respiram no dia a dia. Antes de abrirem o caixa, depois de fecharem as matrículas e durante as aulas, mantenham o coração conectado com o céu. A oração transforma o ambiente."
  },
  {
    texto: "Não se preocupem com nada, mas em todas as coisas, pela oração e súplicas, apresentem seus pedidos a Deus.",
    referencia: "Filipenses 4:6",
    reflexao: "Quando o cansaço bater ou a preocupação surgir, transformem a ansiedade em oração. O peso do dia a dia fica mais leve quando compartilhado com Deus. Entreguem o comando a Ele e sintam a paz que excede o entendimento."
  },
  {
    texto: "Alegrem-se sempre no Senhor. Novamente direi: alegrem-se!",
    referencia: "Filipenses 4:4",
    reflexao: "A alegria é contagiante e transforma a atmosfera. Sorriam mais, celebrem o progresso de cada aluno, a vida de cada colega. Um ambiente alegre é o melhor cartão de visitas para quem chega ao CT Okinawa."
  },
  {
    texto: "O Senhor te abençoe e te guarde; o Senhor faça resplandecer o seu rosto sobre ti e te conceda graça.",
    referencia: "Números 6:24-25",
    reflexao: "Que a bênção divina acompanhe cada um de vocês ao longo do dia. Que os alunos sintam essa luz e essa graça ao entrarem no tatame. Vocês são canais de bênção para toda a comunidade do CT Okinawa."
  }
];

export function getVersiculoDoDia() {
  const hoje = new Date();
  const diaDoAno = Math.floor((hoje.getTime() - new Date(hoje.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
  const indice = diaDoAno % versiculos.length;
  return versiculos[indice];
}