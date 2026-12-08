// ── País ──────────────────────────────────────────────────────────────────────
export interface PaisView {
  id: number;
  nomePais: string;
  sigla: string;
  ddi: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface PaisCreate {
  nomePais: string;
  sigla: string;
  ddi: string;
  ativo: boolean;
}
export type PaisUpdate = PaisCreate;

// ── Estado ───────────────────────────────────────────────────────────────────
export interface EstadoView {
  id: number;
  nomeEstado: string;
  uf: string;
  idPais: number;
  nomePais?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface EstadoCreate {
  nomeEstado: string;
  uf: string;
  idPais: number;
  ativo: boolean;
}
export type EstadoUpdate = EstadoCreate;

// ── Cidade ────────────────────────────────────────────────────────────────────
export interface CidadeView {
  id: number;
  nomeCidade: string;
  ddd: string;
  idEstado: number;
  nomeEstado?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface CidadeCreate {
  nomeCidade: string;
  ddd: string;
  idEstado: number;
  ativo: boolean;
}
export type CidadeUpdate = CidadeCreate;

// ── Cargo ─────────────────────────────────────────────────────────────────────
export interface CargoView {
  id: number;
  nomeCargo: string;
  setor?: string;
  salarioBase: number;
  exigeCnh: boolean;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface CargoCreate {
  nomeCargo: string;
  setor?: string;
  salarioBase: number;
  exigeCnh: boolean;
  ativo: boolean;
}

export type CargoUpdate = CargoCreate;

// ── Fornecedor ────────────────────────────────────────────────────────────────
export interface FornecedorView {
  id: number;
  nome: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  nomeCidade?: string;
  idCondicaoPagamento: number;
  nomeCondicaoPagamento?: string;
  idTransportadora?: number;
  nomeTransportadora?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface FornecedorCreate {
  nome: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  idCondicaoPagamento: number;
  idTransportadora?: number;
  ativo: boolean;
}

export type FornecedorUpdate = FornecedorCreate;

// ── Funcionário ───────────────────────────────────────────────────────────────
export interface FuncionarioView {
  id: number;
  nome: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  nomeCidade?: string;
  idCargo?: number;
  nomeCargo?: string;
  pis?: string;
  salario?: number;
  carregaHoraria?: number;
  dataAdmissao?: string;
  dataDemissao?: string;
  sexo?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface FuncionarioCreate {
  nome: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  idCargo?: number;
  pis?: string;
  salario?: number;
  carregaHoraria?: number;
  dataAdmissao?: string;
  dataDemissao?: string;
  sexo?: string;
  ativo: boolean;
}
export type FuncionarioUpdate = FuncionarioCreate;

// ── Cliente ───────────────────────────────────────────────────────────────────
export interface ClienteView {
  id: number;
  nome: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  nomeCidade?: string;
  pf: boolean;
  dataNascimento?: string;
  sexo?: string;
  limiteCredito: number;
  idCondicaoPagamento?: number;
  nomeCondicaoPagamento?: string;
  funcionalKids: boolean;
  nomeResponsavel?: string;
  cpfResponsavel?: string;
  parentescoResponsavel?: string;
  observacao?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface ClienteCreate {
  nome: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  pf: boolean;
  dataNascimento?: string;
  sexo?: string;
  limiteCredito: number;
  idCondicaoPagamento?: number;
  funcionalKids: boolean;
  nomeResponsavel?: string;
  cpfResponsavel?: string;
  parentescoResponsavel?: string;
  observacao?: string;
  ativo: boolean;
}
export type ClienteUpdate = ClienteCreate;

// ── Produto ───────────────────────────────────────────────────────────────────
export interface ProdutoView {
  id: number;
  nomeProduto: string;
  referencia?: string;
  unidadeId?: number;
  marcaId?: number;
  categoriaId?: number;
  descricao?: string;
  codigoBarras?: string;
  custoCompra: number;
  precoVenda: number;
  lucroPercentual: number;
  estoque: number;
  estoqueAnterior: number | null;
  estoqueMinimo: number;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
  nomeUnidade?: string;
  siglaUnidade?: string;
  nomeMarca?: string;
  nomeCategoria?: string;
}
export interface ProdutoCreate {
  nomeProduto: string;
  referencia?: string;
  unidadeId?: number;
  marcaId?: number;
  categoriaId?: number;
  descricao?: string;
  codigoBarras?: string;
  custoCompra: number;
  precoVenda: number;
  lucroPercentual: number;
  ativo: boolean;
}
export type ProdutoUpdate = ProdutoCreate;

// ── Plano ─────────────────────────────────────────────────────────────────────
export interface PlanoView {
  id: number;
  nomePlano: string;
  valor: number;
  duracaoMeses: number;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface PlanoCreate {
  nomePlano: string;
  valor: number;
  duracaoMeses: number;
  ativo: boolean;
}
export type PlanoUpdate = PlanoCreate;

// ── Matrícula ─────────────────────────────────────────────────────────────────
export interface MatriculaView {
  id: number;
  notaVendaId: number | null;
  planoId: number;
  nomePlano: string;
  duracaoMeses: number;
  valor: number;
  dataInicio: string;
  dataFim: string;
  dataCriacao: string;
  clienteId: number;
  nomeCliente: string;
  numeroNota: string;
  modelo: string;
  serie: string;
  statusNota?: string;
  notaAtiva: boolean;
  situacao: 'Vigente' | 'Programada' | 'Encerrada' | 'Cancelada';
}

// ── Forma de Pagamento ────────────────────────────────────────────────────────
export interface FormaPagamentoView {
  id: number;
  nomeFormaPagamento: string;
  aceitaParcela: boolean;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface FormaPagamentoCreate {
  nomeFormaPagamento: string;
  aceitaParcela: boolean;
  ativo: boolean;
}
export type FormaPagamentoUpdate = FormaPagamentoCreate;

// ── Condição de Pagamento ─────────────────────────────────────────────────────
export interface CondicaoPagamentoView {
  id: number;
  nomeCondicao: string;
  taxaJuros: number;
  multa: number;
  desconto: number;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}
export interface CondicaoPagamentoCreate {
  nomeCondicao: string;
  taxaJuros: number;
  multa: number;
  desconto: number;
  ativo: boolean;
  parcelas: { id?: number; numero: number; dias: number; percentual: number; formaPagamentoId: number }[];
}
export type CondicaoPagamentoUpdate = CondicaoPagamentoCreate;

// ── Parcela Condição de Pagamento ─────────────────────────────────────────────
export interface ParcelaCondicaoPagamentoView {
  id: number;
  numero: number;
  dias: number;
  percentual: number;
  condicaoPagamentoId: number;
  nomeCondicao?: string;
  formaPagamentoId: number;
  nomeFormaPagamento?: string;
  ativo: boolean;
}
export interface ParcelaCondicaoPagamentoCreate {
  numero: number;
  dias: number;
  percentual: number;
  condicaoPagamentoId: number;
  formaPagamentoId: number;
  ativo: boolean;
}
export type ParcelaCondicaoPagamentoUpdate = ParcelaCondicaoPagamentoCreate;

// ── Conta a Receber ───────────────────────────────────────────────────────────
export interface ContaReceberView {
  id: number;
  numeroNota: string | null;
  modelo: string | null;
  serie: string | null;
  matriculaId: number | null;
  notaVendaId: number | null;
  clienteId: number;
  nomeCliente?: string;
  numParcela: number;
  valorParcela: number;
  valorNoPrazo?: number | null;
  dataEmissao: string;
  dataVencimento: string;
  dataRecebimento?: string;
  dataCancelamento?: string;
  valorRecebido?: number;
  juros: number;
  multa: number;
  desconto: number;
  status: string;
  ativo: boolean;
  formaPagamentoId?: number;
  nomeFormaPagamento?: string;
  observacao?: string;
  criadoEm: string;
  atualizadoEm?: string;
}
export interface ContaReceberCreate {
  numeroNota: string;
  modelo: string;
  serie: string;
  clienteId: number;
  numParcela: number;
  valorParcela: number;
  dataEmissao: string;
  dataVencimento: string;
  dataRecebimento?: string;
  valorRecebido?: number;
  juros: number;
  multa: number;
  desconto: number;
  status: string;
  ativo: boolean;
  formaPagamentoId?: number;
  observacao?: string;
}
export type ContaReceberUpdate = ContaReceberCreate;

export interface ContaReceberLoteCreate {
  clienteId: number;
  valorTotal: number;
  dataEmissao: string;
  observacao?: string;
  status: string;
  ativo: boolean;
}

export interface ContaReceberBaixaLote {
  ids: number[];
  dataRecebimento: string;
}

export interface ContaReceberParcelaInput {
  numParcela: number;
  dataVencimento: string;
  valorParcela: number;
  dataRecebimento?: string;
}

export interface ContaReceberParcelasCreate {
  numeroNota: string;
  modelo: string;
  serie: string;
  clienteId: number;
  dataEmissao: string;
  parcelas: ContaReceberParcelaInput[];
  juros: number;
  multa: number;
  desconto: number;
  formaPagamentoId?: number;
  observacao?: string;
}

// ── Conta a Pagar ─────────────────────────────────────────────────────────────
export interface ContaPagarView {
  id: number;
  notaCompraId?: number;
  fornecedorId: number;
  nomeFornecedor?: string;
  modelo: string;
  serie: string;
  numeroNota: string;
  numParcela: number;
  parcelasPagas: number;
  valorTotal: number;
  valorParcela: number;
  proximaParcelaId?: number;
  valorProximaParcela?: number;
  proximoVencimento?: string;
  dataEmissao: string;
  dataVencimento: string;
  dataPagamento?: string;
  valorPago?: number;
  juros: number;
  multa: number;
  desconto: number;
  status: string;
  ativo: boolean;
  formaPagamentoId?: number;
  nomeFormaPagamento?: string;
  observacao?: string;
  criadoEm: string;
  atualizadoEm?: string;
}
export interface ContaPagarParcelaInput {
  dataVencimento: string;
  valorParcela: number;
  dataPagamento?: string;
}
export interface ContaPagarCreate {
  notaCompraId?: number;
  fornecedorId: number;
  modelo: string;
  serie: string;
  numeroNota: string;
  dataEmissao: string;
  parcelas: ContaPagarParcelaInput[];
  juros: number;
  multa: number;
  desconto: number;
  status: string;
  ativo: boolean;
  formaPagamentoId?: number;
  observacao?: string;
}
export type ContaPagarUpdate = ContaPagarCreate;

export interface ContaPagarParcela {
  id: number;
  contaPagarId: number;
  numParcela: number;
  dataVencimento: string;
  valorParcela: number;
  valorNoPrazo?: number | null;
  pago: boolean;
  dataPagamento?: string;
  valorPago?: number;
  cancelada: boolean;
  dataCancelamento?: string;
}

// ── Nota de Venda ─────────────────────────────────────────────────────────────
export interface NotaVendaView {
  id: number;
  numeroNota: string;
  modelo: string;
  serie: string;
  clienteId: number;
  nomeCliente?: string;
  dataEmissao: string;
  transportadoraId?: number;
  nomeTransportadora?: string;
  placaVeiculo?: string;
  tipoFrete: string;
  valorFrete: number;
  desconto: number;
  outrosCustos?: number;
  totalProdutos: number;
  totalPagar: number;
  condicaoPagamentoId?: number;
  nomeCondicaoPagamento?: string;
  observacao?: string;
  status?: string;
  ativo: boolean;
  planoId?: number;
  nomePlano?: string;
  valorPlano?: number;
  duracaoPlanoMeses?: number;
  produtos?: NotaVendaItemView[];
  parcelas?: ParcelaNotaVenda[];
  criadoEm: string;
  atualizadoEm?: string;
  dataCriacao: string;
  dataAtualizacao?: string;
}
export interface NotaVendaCreate {
  numeroNota: string;
  modelo: string;
  serie: string;
  clienteId: number;
  dataEmissao: string;
  transportadoraId?: number;
  placaVeiculo?: string;
  tipoFrete: string;
  valorFrete: number;
  valorSeguro?: number;
  desconto: number;
  outrosCustos?: number;
  totalProdutos: number;
  condicaoPagamentoId?: number;
  observacao?: string;
  status?: string;
  ativo: boolean;
  planoId?: number;
  valorPlano?: number;
  produtos?: NotaVendaItemCreate[];
  itens?: NotaVendaItemCreate[];
  parcelas?: ParcelaNotaVenda[];
}
export type NotaVendaUpdate = NotaVendaCreate;

// ── Parcela de Nota de Venda ──────────────────────────────────────────────────
export interface ParcelaNotaVenda {
  id: number;
  numParcela: number;
  formaPagamentoId?: number;
  nomeFormaPagamento?: string;
  dataVencimento: string;
  valorParcela: number;
  pago: boolean;
  dataPagamento?: string;
}

// ── Parcelas de Nota de Compra ────────────────────────────────────────────
export interface ParcelaNotaCompra {
  id: number;
  numParcela: number;
  formaPagamentoId?: number;
  nomeFormaPagamento?: string;
  dataVencimento: string;
  valorParcela: number;
  pago: boolean;
  dataPagamento?: string;
}

// ── Item de Nota de Venda (chave composta — espelha NotaVendaProduto do backend) ─
export interface NotaVendaItemView {
  numeroNota: string;
  modelo: string;
  serie: string;
  clienteId: number;
  produtoId: number;
  unidadeId: number;
  quantidade: number;
  quantidadeBaixada: number;
  precoUnit: number;
  desconto: number;
  total: number;
  ativo: boolean;
  criadoEm?: string;
  nomeProduto?: string;
  nomeCliente?: string;
}
export interface NotaVendaItemCreate {
  numeroNota: string;
  modelo: string;
  serie: string;
  clienteId: number;
  produtoId: number;
  unidadeId: number;
  quantidade: number;
  precoUnit: number;
  desconto: number;
  ativo: boolean;
}
export interface NotaVendaItemUpdate {
  unidadeId: number;
  quantidade: number;
  precoUnit: number;
  desconto: number;
  ativo: boolean;
}

// ── Nota de Compra ────────────────────────────────────────────────────────────
export interface NotaCompraView {
  id: number;
  fornecedorId: number;
  nomeFornecedor?: string;
  numeroNota: string;
  modelo: string;
  serie: string;
  dataEmissao: string;
  dataChegada?: string;
  chaveAcesso?: string;
  tipoFrete: string;
  valorFrete: number;
  valorSeguro: number;
  outrasDespesas: number;
  totalProdutos: number;
  totalPagar: number;
  condicaoPagamentoId?: number;
  nomeCondicaoPagamento?: string;
  transportadoraId?: number;
  nomeTransportadora?: string;
  placaVeiculo?: string;
  observacao?: string;
  status?: string;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm?: string;
}
export interface NotaCompraCreate {
  fornecedorId: number;
  numeroNota: string;
  modelo: string;
  serie: string;
  dataEmissao: string;
  dataChegada?: string;
  tipoFrete: string;
  valorFrete: number;
  valorSeguro: number;
  outrasDespesas: number;
  totalProdutos: number;
  condicaoPagamentoId?: number;
  transportadoraId?: number;
  placaVeiculo?: string;
  observacao?: string;
  status?: string;
  ativo: boolean;
  itens?: (NotaCompraItemCreate & { id?: number })[];
}
export type NotaCompraUpdate = NotaCompraCreate;

// ── Item de Nota de Compra ────────────────────────────────────────────────────
export interface NotaCompraItemView {
  id: number;
  quantidade: number;
  precoUnit: number;
  descontoUnit: number;
  liquidoUnit: number;
  total: number;
  rateio: number;
  custoFinalUnit: number;
  custoFinal: number;
  notaCompraId: number;
  produtoId: number;
  unidadeId: number;
  nomeProduto?: string;
  nomeUnidade?: string;
  ativo: boolean;
}
export interface NotaCompraItemCreate {
  notaCompraId: number;
  produtoId: number;
  unidadeId: number;
  quantidade: number;
  precoUnit: number;
  descontoUnit: number;
  ativo?: boolean;
  // campos auxiliares para exibição
  nomeProduto?: string;
  nomeUnidade?: string;
}
export type NotaCompraItemUpdate = NotaCompraItemCreate;

// ── Unidade de Medida ────────────────────────────────────────────────────────
export interface UnidadeMedidaView {
  id: number;
  nomeUnidade: string;
  sigla?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface UnidadeMedidaCreate {
  nomeUnidade: string;
  sigla?: string;
  ativo: boolean;
}

export type UnidadeMedidaUpdate = UnidadeMedidaCreate;

// ── Marca ────────────────────────────────────────────────────────────────────
export interface MarcaView {
  id: number;
  nomeMarca: string;
  descricao?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface MarcaCreate {
  nomeMarca: string;
  descricao?: string;
  ativo: boolean;
}

export type MarcaUpdate = MarcaCreate;

// ── Categoria ────────────────────────────────────────────────────────────────
export interface CategoriaView {
  id: number;
  nomeCategoria: string;
  descricao?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface CategoriaCreate {
  nomeCategoria: string;
  descricao?: string;
  ativo: boolean;
}

export type CategoriaUpdate = CategoriaCreate;

// ── Transportadora ───────────────────────────────────────────────────────────
export interface TransportadoraView {
  id: number;
  nome: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  nomeCidade?: string;
  tipoPessoa: string;
  idCondicaoPagamento: number;
  nomeCondicaoPagamento?: string;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface TransportadoraCreate {
  nome: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  rgIe?: string;
  contato2?: string;
  celular?: string;
  email?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  idCidade: number;
  tipoPessoa: string;
  idCondicaoPagamento: number;
  ativo: boolean;
  veiculos?: { veiculoOrigemId: number; placa: string }[];
  veiculosNovos?: Omit<VeiculoCreate, 'transportadoraId'>[];
  veiculosRemover?: number[];
}

export type TransportadoraUpdate = TransportadoraCreate;

// ── Veículo ────────────────────────────────────────────────────────────

export interface VeiculoView {
  id: number;
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  descricao?: string;
  transportadoraId: number;
  vinculoId?: number;
  vinculoPrincipal?: boolean;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface VeiculoCreate {
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  descricao?: string;
  transportadoraId: number;
  ativo: boolean;
}

export type VeiculoUpdate = VeiculoCreate;