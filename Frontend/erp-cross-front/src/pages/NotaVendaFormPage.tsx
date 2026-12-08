import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import type { AxiosError } from 'axios';
import { FileDown, Search, Trash2 } from 'lucide-react';
import { NotaVendaService, NotaVendaItemService } from '../services/notaVendaService';
import { ProdutoService } from '../services/produtoService';
import { ParcelaCondicaoPagamentoService } from '../services/parcelaCondicaoPagamentoService';
import { UnidadeMedidaService } from '../services/unidadeMedidaService';
import type { NotaVendaCreate, ParcelaNotaCompra, UnidadeMedidaView } from '../types/entities';
import CondicaoPagamentoLookupModal from '../components/CondicaoPagamentoLookupModal';
import ClienteLookupModal from '../components/ClienteLookupModal';
import TransportadoraLookupModal from '../components/TransportadoraLookupModal';
import ProdutoLookupModal from '../components/ProdutoLookupModal';
import CurrencyInput from '../components/CurrencyInput';
import { calcularLinhaProduto } from '../utils/calculoProduto';
import VeiculoLookupModal from '../components/VeiculoLookupModal';
import PlanoLookupModal from '../components/PlanoLookupModal';
import './PaisesPage.css';

function toInputDate(value: string | null |undefined): string {
  if (!value) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(value))
    return value;

  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (br)
    return `${br[3]}-${br[2]}-${br[1]}`;

  if (value.includes('T'))
    return value.split('T')[0];

  const d = new Date(value);

  if (isNaN(d.getTime()))
    return '';

  return d.toISOString().split('T')[0];
}

function today(): string {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0];
}

// Tipo interno para uso no formulário (diferente do NotaVendaItemCreate)
interface ProdutoFormulario {
  idProduto: number;
  produtoId?: number;
  quantidade: number;
  precoUnit: number;
  descontoEntrada: string;
  idNotaVenda?: number;
  notaVendaId?: number;
  nomeProduto?: string;
  unidadeMedidaId?: number;
  unidadeId?: number;
  nomeUnidade?: string;
  quantidadeOriginal?: number;
}

interface PlanoSelecionado {
  id: number;
  nomePlano: string;
  duracaoMeses: number;
  valor: number;
}

type ConsultaEstoque =
  | { status: 'carregando' }
  | { status: 'erro' }
  | { status: 'pronto'; estoque: number };

const EMPTY: NotaVendaCreate = {
  clienteId: 0,

  numeroNota: '',
  modelo: '',
  serie: '',

  dataEmissao: today(),

  tipoFrete: 'CIF',

  valorFrete: 0,
  valorSeguro: 0,
  desconto: 0,
  outrosCustos: 0,

  totalProdutos: 0,

  condicaoPagamentoId: undefined,

  transportadoraId: undefined,

  placaVeiculo: '',

  observacao: '',

  status: 'ABERTA',

  ativo: true,
};
export default function NotaVendaFormPage({ onClose }: { onClose?: () => void } = {}) {
  const { numeroNota, modelo, serie, clienteId } = useParams<{
    numeroNota: string;
    modelo: string;
    serie: string;
    clienteId: string;
  }>();

  const navigate = useNavigate();
  const isEdit = !!(numeroNota && modelo && serie && clienteId);

  const [form, setForm] = useState<NotaVendaCreate>(EMPTY);
  const [produtos, setProdutos] = useState<ProdutoFormulario[]>([]);
  const [plano, setPlano] = useState<PlanoSelecionado | null>(null);
  const [estoques, setEstoques] = useState<Record<number, ConsultaEstoque>>({});
  const [quantidadesOriginais, setQuantidadesOriginais] = useState<Record<number, number>>({});
  const [nomeCliente, setNomeCliente] = useState('');
  const [nomeTransportadora, setNomeTransportadora] = useState('');
  const [nomeCondicao, setNomeCondicao] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [descontoFocado, setDescontoFocado] = useState<number | null>(null);
  const [descontoTooltipPos, setDescontoTooltipPos] = useState<{ top: number; left: number; placement: 'top' | 'bottom' } | null>(null);
  const descontoInputRef = useRef<HTMLInputElement | null>(null);
  const [showCondicaoModal, setShowCondicaoModal] = useState(false);
  const [showClienteModal, setShowClienteModal] = useState(false);
  const [showTransportadoraModal, setShowTransportadoraModal] = useState(false);
  const [showProdutoModal, setShowProdutoModal] = useState(false);
  const [showVeiculoModal, setShowVeiculoModal] = useState(false);
  const [showPlanoModal, setShowPlanoModal] = useState(false);
  const [notaValidada, setNotaValidada] = useState(false);
  const [parcelas, setParcelas] = useState<ParcelaNotaCompra[]>([]);
  const [unidades, setUnidades] = useState<UnidadeMedidaView[]>([]);

  async function consultarEstoque(produtoId: number) {
    setEstoques(atuais => ({ ...atuais, [produtoId]: { status: 'carregando' } }));
    try {
      const resposta = await ProdutoService.getById(produtoId);
      setEstoques(atuais => ({ ...atuais, [produtoId]: { status: 'pronto', estoque: resposta.data.estoque } }));
    } catch {
      setEstoques(atuais => ({ ...atuais, [produtoId]: { status: 'erro' } }));
    }
  }

  useEffect(() => {
    if (descontoFocado === null) return;

    const atualizarPosicao = () => {
      const input = descontoInputRef.current;
      if (!input) return;
      const rect = input.getBoundingClientRect();
      const placement = rect.top >= 80 ? 'top' : 'bottom';
      setDescontoTooltipPos({
        top: placement === 'top' ? rect.top - 8 : rect.bottom + 8,
        left: Math.min(window.innerWidth - 90, Math.max(90, rect.left + rect.width / 2)),
        placement,
      });
    };

    atualizarPosicao();
    window.addEventListener('scroll', atualizarPosicao, true);
    window.addEventListener('resize', atualizarPosicao);
    return () => {
      window.removeEventListener('scroll', atualizarPosicao, true);
      window.removeEventListener('resize', atualizarPosicao);
    };
  }, [descontoFocado]);

  useEffect(() => {
    UnidadeMedidaService.getAll()
      .then(res => setUnidades(res.data))
      .catch(() => setUnidades([]));
  }, []);

  useEffect(() => {
    if (!isEdit) {
      setLoading(false);
      return;
    }

    NotaVendaService.getByKey(numeroNota!, modelo!, serie!, Number(clienteId))
      .then(res => {
        const n = res.data;
        setForm({
          clienteId: n.clienteId,
          numeroNota: n.numeroNota,
          modelo: n.modelo,
          serie: n.serie,
          dataEmissao: toInputDate(n.dataEmissao),
          tipoFrete: 'CIF',
          valorFrete: 0,
          valorSeguro: 0,
          desconto: n.desconto,
          outrosCustos: 0,
          totalProdutos: n.totalProdutos,
          condicaoPagamentoId: n.condicaoPagamentoId,
          transportadoraId: n.transportadoraId,
          placaVeiculo: n.placaVeiculo ?? '',
          observacao: n.observacao ?? '',
          status: n.status ?? 'ABERTA',
          ativo: n.ativo,
        });
        setNomeCliente(n.nomeCliente ?? '');
        setNomeTransportadora(n.nomeTransportadora ?? '');
        setNomeCondicao(n.nomeCondicaoPagamento ?? '');
        if (n.planoId && n.nomePlano !== undefined && n.valorPlano !== undefined && n.duracaoPlanoMeses !== undefined)
          setPlano({ id: n.planoId, nomePlano: n.nomePlano, valor: n.valorPlano, duracaoMeses: n.duracaoPlanoMeses });
        setNotaValidada(true); // Auto-validate when editing
        
        // Carregar produtos
        return NotaVendaItemService.getByNota(numeroNota!, modelo!, serie!, Number(clienteId));
      })
      .then(res => {
        setQuantidadesOriginais(Object.fromEntries(
          res.data.filter(item => item.ativo).map(item => [item.produtoId, item.quantidade]),
        ));
        // Converter do formato backend para o formato interno do frontend
        setProdutos(res.data.filter(item => item.ativo).map(item => ({
          idProduto: item.produtoId,
          produtoId: item.produtoId,
          quantidade: item.quantidade,
          precoUnit: item.precoUnit,
          descontoEntrada: item.desconto
            ? item.desconto.toFixed(2).replace('.', ',')
            : '',
          nomeProduto: item.nomeProduto,
          unidadeMedidaId: item.unidadeId,
          unidadeId: item.unidadeId,
          quantidadeOriginal: item.quantidade,
        })));
        res.data.filter(item => item.ativo).forEach(item => { void consultarEstoque(item.produtoId); });
      })
      .catch(() => navigate('/notas-venda'))
      .finally(() => setLoading(false));
  }, [numeroNota, modelo, serie, clienteId, isEdit, navigate]);

  // Gera as parcelas a partir da condição de pagamento escolhida e do total da nota
  useEffect(() => {
    if (!form.condicaoPagamentoId) {
      setParcelas([]);
      return;
    }

    const calculatedTotalProd = produtos.reduce(
      (sum, p) => sum + calcularLinhaProduto(p.quantidade, p.precoUnit, p.descontoEntrada).total,
      0,
    );

    const totalPag = calculatedTotalProd + (plano?.valor ?? 0);

    if (totalPag <= 0) {
      setParcelas([]);
      return;
    }

    let cancelado = false;

    ParcelaCondicaoPagamentoService.getByCondicaoId(form.condicaoPagamentoId)
      .then(res => {
        if (cancelado) return;

        const base = form.dataEmissao ? new Date(form.dataEmissao + 'T00:00:00') : new Date();
        const defs = [...res.data].sort((a, b) => a.numero - b.numero);
        let acumulado = 0;

        const geradas: ParcelaNotaCompra[] = defs.map((d, i) => {
          const ultima = i === defs.length - 1;
          const valor = ultima
            ? Math.round((totalPag - acumulado) * 100) / 100
            : Math.round(totalPag * d.percentual) / 100;
          acumulado += valor;

          const venc = new Date(base);
          venc.setDate(venc.getDate() + d.dias);

          return {
            id: d.id,
            numParcela: d.numero,
            formaPagamentoId: d.formaPagamentoId,
            nomeFormaPagamento: d.nomeFormaPagamento,
            dataVencimento: toInputDate(venc.toISOString()),
            valorParcela: valor,
            pago: false,
          };
        });

        setParcelas(geradas);
      })
      .catch(() => setParcelas([]));

    return () => { cancelado = true; };
  }, [form.condicaoPagamentoId, form.dataEmissao, produtos, plano]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    if (!form.numeroNota.trim()) {
      setError('Número da nota é obrigatório.');
      return;
    }

    if (!form.modelo.trim()) {
      setError('Modelo é obrigatório.');
      return;
    }

    if (!form.serie.trim()) {
      setError('Série é obrigatória.');
      return;
    }

    if (!form.clienteId) {
      setError('Cliente é obrigatório.');
      return;
    }

    if (!form.dataEmissao) {
      setError('Data de emissão é obrigatória.');
      return;
    }

    if (form.dataEmissao > maxDataPermitida) {
      setError('A data de emissão não pode ser posterior à data atual.');
      return;
    }

    if (!form.condicaoPagamentoId) {
      setError('Condição de pagamento é obrigatória.');
      return;
    }

    // Validação de duplicação: verificar se já existe uma nota com esses dados
    if (!isEdit) {
      try {
        const existing = await NotaVendaService.getByKey(form.numeroNota, form.modelo, form.serie, form.clienteId);
        if (existing && existing.data) {
          setError(`Este cliente já possui uma nota com Modelo '${form.modelo}', Série '${form.serie}' e Número '${form.numeroNota}'.`);
          return;
        }
      } catch (err) {
        if (!isAxiosError(err) || err.response?.status !== 404) {
          setError('Não foi possível verificar se a nota já existe. Tente novamente.');
          return;
        }
      }
    }

    if (produtos.some(produto => !Number.isFinite(produto.quantidade) || produto.quantidade <= 0)) {
      setError('A quantidade de cada produto deve ser maior que zero.');
      return;
    }

    if (new Set(produtos.map(produto => produto.idProduto)).size !== produtos.length) {
      setError('Cada produto pode aparecer apenas uma vez na nota de venda.');
      return;
    }

    if (produtos.length === 0 && !plano) {
      setError('Adicione ao menos um produto ou um plano antes de salvar a nota de venda.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const formToSave = { 
        ...form, 
        totalProdutos: calculatedTotalProdutos,
        planoId: plano?.id,
        valorPlano: plano?.valor,
        // Enviar a data como string YYYY-MM-DD (sem hora)
        dataEmissao: form.dataEmissao || new Date().toISOString().split('T')[0],
      };

      const chave = {
        numeroNota: isEdit ? numeroNota! : form.numeroNota,
        modelo: isEdit ? modelo! : form.modelo,
        serie: isEdit ? serie! : form.serie,
        clienteId: isEdit ? Number(clienteId) : form.clienteId,
      };

      const itensAtuais = isEdit
        ? (await NotaVendaItemService.getByNota(chave.numeroNota, chave.modelo, chave.serie, chave.clienteId)).data.filter(item => item.ativo)
        : [];
      const saldos = await Promise.all(produtos.map(produto => ProdutoService.getById(produto.idProduto)));
      for (let indice = 0; indice < produtos.length; indice++) {
        const produto = produtos[indice];
        const anterior = itensAtuais.find(item => item.produtoId === produto.idProduto);
        const baixadaAnterior = anterior?.quantidadeBaixada ?? 0;
        const quantidadeAnterior = anterior?.quantidade ?? 0;
        const saidaAdicional = Math.max(0, baixadaAnterior + produto.quantidade - quantidadeAnterior) - baixadaAnterior;
        const disponivel = saldos[indice].data.estoque;
        if (saidaAdicional > disponivel) {
          setEstoques(atuais => ({ ...atuais, [produto.idProduto]: { status: 'pronto', estoque: disponivel } }));
          setError(`Estoque insuficiente para ${produto.nomeProduto ?? saldos[indice].data.nomeProduto}. Disponível em estoque: ${disponivel}.`);
          setSaving(false);
          return;
        }
      }

      formToSave.itens = produtos.map(produto => {
        const { descontoUnit } = calcularLinhaProduto(produto.quantidade, produto.precoUnit, produto.descontoEntrada);
        return {
          ...chave,
          produtoId: produto.idProduto,
          unidadeId: produto.unidadeMedidaId || produto.unidadeId || 0,
          quantidade: produto.quantidade,
          precoUnit: produto.precoUnit,
          desconto: descontoUnit,
          ativo: true,
        };
      });
      if (isEdit) {
        await NotaVendaService.update(chave.numeroNota, chave.modelo, chave.serie, chave.clienteId, formToSave);
      } else {
        await NotaVendaService.create(formToSave);
      }

      if (onClose) onClose();
      else navigate('/notas-venda');

    } catch (err) {

      const axiosErr =
        err as AxiosError<{ message: string }>;

      const backendMessage = axiosErr.response?.data?.message;

      if (backendMessage) {

        // Mensagens de negócio do backend (ex.: estoque insuficiente, nota duplicada)
        setError(backendMessage);

      } else if (axiosErr.response?.status === 409) {

        setError('Já existe uma nota com esses dados.');

      } else {

        setError(
          'Erro ao salvar a nota de venda.'
        );

      }

      setSaving(false);

    }

  }

  const calculatedTotalProdutos = produtos.reduce(
    (sum, p) => sum + calcularLinhaProduto(p.quantidade, p.precoUnit, p.descontoEntrada).total,
    0,
  );
  const totalPagar = calculatedTotalProdutos + (plano?.valor ?? 0);

  const canFillForm = form.numeroNota.trim() !== '' && 
                      form.modelo.trim() !== '' && 
                      form.serie.trim() !== '';

  const canValidateNota = canFillForm && form.clienteId > 0 && !notaValidada;

  const maxDataPermitida = today();

  async function handleValidateNota() {
    if (!form.numeroNota.trim()) {
      setError('Número da nota é obrigatório.');
      return;
    }
    if (!form.modelo.trim()) {
      setError('Modelo é obrigatório.');
      return;
    }
    if (!form.serie.trim()) {
      setError('Série é obrigatória.');
      return;
    }
    if (!form.clienteId) {
      setError('Cliente é obrigatório.');
      return;
    }

    // Validação de duplicação: verificar se já existe uma nota com esses dados
    try {
        const existing = await NotaVendaService.getByKey(form.numeroNota, form.modelo, form.serie, form.clienteId);
      if (existing && existing.data) {
          setError(`Este cliente já possui uma nota com Modelo '${form.modelo}', Série '${form.serie}' e Número '${form.numeroNota}'.`);
        return;
      }
    } catch (err) {
      if (!isAxiosError(err) || err.response?.status !== 404) {
        setError('Não foi possível verificar se a nota já existe. Tente novamente.');
        return;
      }
    }

    setError('');
    setNotaValidada(true);
  }

  if (loading) {

    return (
      <div className="page-container">
        <div className="table-loading">
          Carregando...
        </div>
      </div>
    );

  }
    return (
    <>
      <div className="page-container">

        <div className="page-header">
          <div className="page-title-area">
            <FileDown size={24} className="page-title-icon" />

            <h1 className="page-title">
              {isEdit
                ? 'Editar Nota de Venda'
                : 'Nova Nota de Venda'}
            </h1>
          </div>
        </div>

        <div className="form-card">

          <form
            onSubmit={handleSave}
            className="form-page nota-compra-form"
          >

            {/* Dados da Nota */}
            <div className="form-section">

              <h2 className="form-section-title">
                Dados da Nota
              </h2>

              <div className="form-row nota-identificacao-row">
                <div className="form-group nota-modelo-field">
                  <label>Modelo *</label>
                  <input type="text" inputMode="numeric" maxLength={5} value={form.modelo} disabled={isEdit || notaValidada}
                    onChange={e => setForm({ ...form, modelo: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
                </div>
                <div className="form-group nota-serie-field">
                  <label>Série *</label>
                  <input type="text" inputMode="numeric" maxLength={5} value={form.serie} disabled={isEdit || notaValidada}
                    onChange={e => setForm({ ...form, serie: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
                </div>
                <div className="form-group nota-numero-field">
                  <label>Número da Nota *</label>
                  <input type="text" inputMode="numeric" maxLength={9} value={form.numeroNota} disabled={isEdit || notaValidada}
                    onChange={e => setForm({ ...form, numeroNota: e.target.value.replace(/\D/g, '').slice(0, 9) })} />
                </div>
                <div className="form-group lookup-code-group nota-parceiro-code-field">
                  <label>Cód.</label>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      type="text"
                      value={form.clienteId > 0 ? form.clienteId : ''}
                      placeholder="ID"
                      readOnly
                      disabled={notaValidada}
                      className="lookup-input"
                      style={{ width: '100%', textAlign: 'center' }}
                    />
                    <button
                      type="button"
                      className="btn-lookup"
                      disabled={notaValidada}
                      onClick={() => setShowClienteModal(true)}
                      title="Pesquisar cliente"
                      style={{ padding: '4px 8px' }}
                    >
                      <Search size={16} />
                    </button>
                  </div>
                </div>

                <div className="form-group nota-parceiro-name-field">
                  <label>Cliente *</label>
                  <input
                    type="text"
                    value={nomeCliente}
                    placeholder="Selecione um cliente..."
                    readOnly
                    disabled={notaValidada}
                    className="lookup-input"
                  />
                </div>

              </div>

              {!isEdit && (
                <div style={{ marginTop: '16px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {!notaValidada ? (
                    <>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={handleValidateNota}
                        disabled={!canValidateNota}
                        title={!canValidateNota ? 'Preencha número, modelo, série e cliente' : 'Validar e liberar preenchimento dos demais campos'}
                      >
                        ✓ Validar Nota
                      </button>
                      {error && (
                        <div style={{
                          width: '100%',
                          padding: '8px 12px',
                          backgroundColor: '#dc2626',
                          color: 'white',
                          borderRadius: '4px',
                          fontSize: '0.9em',
                        }}>
                          {error}
                        </div>
                      )}
                    </>
                  ) : (
                    <span style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 12px',
                      backgroundColor: '#10b981',
                      color: 'white',
                      borderRadius: '4px',
                      fontSize: '0.9em',
                      fontWeight: 500
                    }}>
                      ✓ Nota Validada
                    </span>
                  )}
                </div>
              )}

              <div className="form-row nota-datas-row">

                <div className="form-group nota-data-field">
                  <label>Data de Emissão *</label>

                  <input
                    type="date"
                    value={form.dataEmissao}
                    max={maxDataPermitida}
                    aria-invalid={form.dataEmissao > maxDataPermitida}
                    disabled={!notaValidada || (isEdit && !!plano)}
                    onChange={e =>
                      setForm({
                        ...form,
                        dataEmissao: e.target.value
                      })
                    }
                  />
                  {form.dataEmissao > maxDataPermitida && (
                    <div className="form-error">A data de emissão não pode ser posterior à data atual.</div>
                  )}
                </div>

              </div>

            </div>
                        {/* Cliente e Pagamento */}
            {!notaValidada && !isEdit && (
              <div style={{
                padding: '12px',
                marginBottom: '16px',
                backgroundColor: '#fef3c7',
                border: '1px solid #fcd34d',
                borderRadius: '4px',
                color: '#78350f',
                fontSize: '0.9em',
                display: 'flex',
                gap: '8px',
                alignItems: 'center'
              }}>
                <span>⚠️</span>
                <span><strong>Atenção:</strong> Valide a nota preenchendo número, modelo, série e cliente para liberar os demais campos.</span>
              </div>
            )}
            {/* Transporte */}
            <div className="form-section">
              <h2 className="form-section-title">
                Transporte
              </h2>

              <div className="form-row nota-transporte-row">
                <div className="form-group lookup-code-group">
                  <label>Cód.</label>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      type="text"
                      value={form.transportadoraId ?? 0 > 0 ? form.transportadoraId ?? 0 : ''}
                      placeholder="ID"
                      readOnly
                      className="lookup-input"
                      style={{ width: '100%', textAlign: 'center' }}
                    />
                    <button
                      type="button"
                      className="btn-lookup"
                      disabled={!notaValidada}
                      onClick={() => setShowTransportadoraModal(true)}
                      title="Pesquisar transportadora"
                      style={{ padding: '4px 8px' }}
                    >
                      <Search size={16} />
                    </button>
                  </div>
                </div>

                <div className="form-group nota-transportadora-field">
                  <label>Transportadora</label>
                  <input
                    type="text"
                    value={nomeTransportadora}
                    placeholder="Selecione uma transportadora..."
                    readOnly
                    disabled={!notaValidada}
                    className="lookup-input"
                  />
                </div>
                <div className="form-group nota-veiculo-field">
                  <label>Placa do Veículo</label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={form.placaVeiculo ?? ''}
                      disabled={true}
                      placeholder="Selecione um veículo"
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setShowVeiculoModal(true)}
                      disabled={!form.transportadoraId || !notaValidada}
                      title={!notaValidada ? 'Valide a nota primeiro' : !form.transportadoraId ? 'Selecione uma transportadora primeiro' : 'Selecionar veículo'}
                    >
                      <Search size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-section">
              <div className="nota-produtos-section-header">
                <h2 className="form-section-title">Plano</h2>
                {!isEdit && <button type="button" className="btn-primary nota-produtos-add-button" disabled={!notaValidada} onClick={() => setShowPlanoModal(true)}>
                  {plano ? 'Trocar Plano' : '+ Adicionar Plano'}
                </button>}
              </div>
              {plano ? (
                <div className="lookup-table-wrap"><table className="data-table">
                  <thead><tr><th>CÓDIGO</th><th>PLANO</th><th>DURAÇÃO</th><th>VALOR</th>{!isEdit && <th></th>}</tr></thead>
                  <tbody><tr><td>{plano.id}</td><td>{plano.nomePlano}</td><td>{plano.duracaoMeses} {plano.duracaoMeses === 1 ? 'mês' : 'meses'}</td>
                    <td>{plano.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                    {!isEdit && <td><button type="button" className="btn-icon" title="Remover plano" onClick={() => setPlano(null)}><Trash2 size={16} /></button></td>}
                  </tr></tbody>
                </table></div>
              ) : <p>Nenhum plano adicionado.</p>}
              {isEdit && plano && <p>O plano e a data de emissão não podem ser alterados após a venda.</p>}
            </div>

            {/* Produtos */}
            <div className="form-section">
              <div className="nota-produtos-section-header">
                <h2 className="form-section-title">Produtos</h2>
                <button
                  type="button"
                  className="btn-primary nota-produtos-add-button"
                  disabled={!notaValidada}
                  onClick={() => setShowProdutoModal(true)}
                >
                  + Adicionar Produto
                </button>
              </div>
              <div className="lookup-table-wrap nota-venda-produtos-wrap">
                <table className="data-table nota-venda-produtos-table">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}>CÓDIGO</th>
                      <th>PRODUTO</th>
                      <th style={{ width: 100 }}>UNIDADE</th>
                      <th style={{ width: 100 }}>QTD</th>
                      <th style={{ width: 140 }}>VALOR UN.</th>
                      <th style={{ width: 100 }}>DESCONTO</th>
                      <th style={{ width: 120 }}>PREÇO LÍQ. UN.</th>
                      <th style={{ width: 100 }}>TOTAL</th>
                      <th style={{ width: 50 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {produtos.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="table-empty">Nenhum produto adicionado.</td>
                      </tr>
                    ) : (
                      produtos.map((p, idx) => {
                        const calculo = calcularLinhaProduto(p.quantidade, p.precoUnit, p.descontoEntrada);
                        const { liquidoUnit, total } = calculo;
                        const unidadeSelecionada = unidades.find(unidade => unidade.id === p.unidadeMedidaId);
                        const consulta = estoques[p.idProduto];
                        const estoqueInsuficiente = consulta?.status === 'pronto'
                          && p.quantidade > consulta.estoque + (p.quantidadeOriginal ?? 0);
                        
                        return (
                        <tr key={idx}>
                          <td className="col-code">{p.idProduto}</td>
                          <td className="col-name">{p.nomeProduto || 'Produto ' + (idx + 1)}</td>
                          <td>
                            {unidadeSelecionada?.sigla ?? p.nomeUnidade ?? '—'}
                          </td>
                          <td>
                            <input
                              type="number"
                              step="1"
                              min="0"
                              disabled={!notaValidada}
                              aria-label={`Quantidade de ${p.nomeProduto ?? `produto ${p.idProduto}`}`}
                              aria-invalid={estoqueInsuficiente}
                              aria-describedby={estoqueInsuficiente ? `estoque-aviso-${idx}` : undefined}
                              value={p.quantidade}
                              onChange={e => {
                                const newProdutos = [...produtos];
                                newProdutos[idx].quantidade = Number(e.target.value);
                                setProdutos(newProdutos);
                                if (error.startsWith('Estoque insuficiente para ')) setError('');
                              }}
                              className="produto-table-input"
                            />
                          </td>
                          <td>
                            <CurrencyInput
                              disabled={!notaValidada}
                              value={p.precoUnit}
                              onChange={value => {
                                const newProdutos = [...produtos];
                                newProdutos[idx].precoUnit = value;
                                setProdutos(newProdutos);
                              }}
                              className="produto-table-input"
                            />
                          </td>
                          <td>
                            <div className="discount-input-wrap">
                              <input
                                type="text"
                                inputMode="text"
                                disabled={!notaValidada}
                                value={p.descontoEntrada}
                                placeholder="Ex.: 10 ou 10,50"
                                onFocus={event => {
                                  descontoInputRef.current = event.currentTarget;
                                  setDescontoFocado(idx);
                                }}
                                onBlur={() => {
                                  descontoInputRef.current = null;
                                  setDescontoFocado(null);
                                  setDescontoTooltipPos(null);
                                }}
                                onChange={e => {
                                  const newProdutos = [...produtos];
                                  newProdutos[idx].descontoEntrada = e.target.value;
                                  setProdutos(newProdutos);
                                }}
                                className="produto-table-input"
                              />
                            </div>
                          </td>
                          <td>
                            R$ {liquidoUnit.toFixed(2).replace('.', ',')}
                          </td>
                          <td>
                            R$ {total.toFixed(2).replace('.', ',')}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn-icon"
                              disabled={!notaValidada}
                              onClick={() => setProdutos(produtos.filter((_, i) => i !== idx))}
                              title="Remover produto"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {produtos.map((produto, idx) => {
                const consulta = estoques[produto.idProduto];
                const nome = produto.nomeProduto ?? `Produto ${produto.idProduto}`;
                if (!consulta || consulta.status === 'carregando')
                  return <div className="form-error" key={idx}>Consultando estoque de {nome}...</div>;
                if (consulta.status === 'erro')
                  return (
                    <div className="form-error" role="alert" key={idx}>
                      Não foi possível consultar o estoque de {nome}.{' '}
                      <button type="button" onClick={() => void consultarEstoque(produto.idProduto)}>Tentar novamente</button>
                    </div>
                  );
                const disponivelParaVenda = consulta.estoque + (produto.quantidadeOriginal ?? 0);
                if (produto.quantidade <= disponivelParaVenda) return null;
                return (
                  <div className="form-error" role="alert" id={`estoque-aviso-${idx}`} key={idx}>
                    Estoque insuficiente para {nome}. Quantidade disponível para esta venda: {disponivelParaVenda.toLocaleString('pt-BR')}.
                  </div>
                );
              })}
              <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', paddingRight: '16px', gap: '32px' }}>
                <div style={{
                  display: 'flex',
                  gap: '40px',
                  alignItems: 'center'
                }}>
                  <div style={{
                    fontSize: '1.1em',
                    fontWeight: '700',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    <span>Total a Receber:</span>
                    <span style={{ fontSize: '1.4em', fontWeight: '800', color: 'var(--text-primary)' }}>
                      R$ {totalPagar.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Formas de Pagamento */}
            <div className="form-section">

              <h2 className="form-section-title">
                Formas de Pagamento
              </h2>

              <div className="form-row">

                <div className="form-group lookup-code-group">
                  <label>Cód.</label>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      type="text"
                      value={form.condicaoPagamentoId ?? 0 > 0 ? form.condicaoPagamentoId ?? 0 : ''}
                      placeholder="ID"
                      readOnly
                      className="lookup-input"
                      style={{ width: '100%', textAlign: 'center' }}
                    />
                    <button
                      type="button"
                      className="btn-lookup"
                      disabled={!notaValidada}
                      onClick={() =>
                        setShowCondicaoModal(true)
                      }
                      title="Pesquisar condição de pagamento"
                      style={{ padding: '4px 8px' }}
                    >
                      <Search size={16} />
                    </button>
                  </div>
                </div>

                <div className="form-group nota-condicao-name-field">
                  <label>Condição de Pagamento *</label>
                  <input
                    type="text"
                    value={nomeCondicao}
                    placeholder="Selecione uma condição..."
                    readOnly
                    disabled={!notaValidada}
                    className="lookup-input"
                  />
                </div>

              </div>

            </div>

            {parcelas.length > 0 && notaValidada && (
              <div className="form-section">
                <h2 className="form-section-title">Parcelas</h2>
                <div className="lookup-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>PARCELA</th>
                        <th>FORMA DE PAGAMENTO</th>
                        <th>DATA VENCIMENTO</th>
                        <th>VALOR BASE (SEM DESCONTO DE PONTUALIDADE)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parcelas.map(p => (
                        <tr key={p.numParcela}>
                          <td>{p.numParcela}</td>
                          <td>{p.nomeFormaPagamento || '—'}</td>
                          <td>{new Date(p.dataVencimento + 'T00:00:00').toLocaleDateString('pt-BR')}</td>
                          <td>R$ {Number(p.valorParcela).toFixed(2).replace('.', ',')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Informações Adicionais */}
            <div className="form-section">

              <h2 className="form-section-title">
                Informações Adicionais
              </h2>

              <div className="form-group">
                <label>Observação</label>

                <textarea
                  rows={4}
                  disabled={!notaValidada}
                  value={form.observacao ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      observacao: e.target.value
                    })
                  }
                />
              </div>

              {error && (
                <div className="form-error">
                  {error}
                </div>
              )}

            </div>

            <div className="form-page-footer">

              <button
                type="submit"
                className="btn-primary"
                disabled={saving}
              >
                {saving
                  ? 'Salvando...'
                  : 'Salvar'}
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => onClose ? onClose() : navigate('/notas-venda')}
              >
                Cancelar
              </button>

            </div>

          </form>

        </div>

      </div>

      {showClienteModal && createPortal(
        <ClienteLookupModal
          onClose={() => setShowClienteModal(false)}
          onSelect={(id, nome, idCondicaoPagamento, nomeCondicaoPagamento) => {
            setForm(current => ({
              ...current,
              condicaoPagamentoId: idCondicaoPagamento || undefined,
              clienteId: id
            }));
            setNomeCliente(nome);
            setNomeCondicao(nomeCondicaoPagamento ?? '');
            setShowClienteModal(false);
          }}
        />
      , document.body)}

      {showTransportadoraModal && createPortal(
        <TransportadoraLookupModal
          onClose={() => setShowTransportadoraModal(false)}
          onSelect={(id, nome) => {
            setForm(current => ({
              ...current,
              transportadoraId: id,
              placaVeiculo: current.transportadoraId === id ? current.placaVeiculo : '',
            }));
            setNomeTransportadora(nome);
            setShowTransportadoraModal(false);
          }}
        />
      , document.body)}

      {showCondicaoModal && createPortal(
        <CondicaoPagamentoLookupModal
          onClose={() =>
            setShowCondicaoModal(false)
          }
          onSelect={(id, nome) => {

            setForm({
              ...form,
              condicaoPagamentoId: id
            });

            setNomeCondicao(nome);

            setShowCondicaoModal(false);
          }}
        />
      , document.body)}

      {showProdutoModal && createPortal(
        <ProdutoLookupModal
          tipo="venda"
          onClose={() => setShowProdutoModal(false)}
          onSelect={(id, nomeProduto, unidadeId, nomeUnidade) => {
            setProdutos(atuais => [...atuais, {
              idProduto: id,
              quantidade: 1,
              quantidadeOriginal: quantidadesOriginais[id] ?? 0,
              precoUnit: 0,
              descontoEntrada: '',
              idNotaVenda: 0,
              nomeProduto: nomeProduto,
              unidadeMedidaId: unidadeId,
              nomeUnidade,
            }]);
            void consultarEstoque(id);
            setShowProdutoModal(false);
          }}
        />
      , document.body)}

      {showPlanoModal && createPortal(
        <PlanoLookupModal onClose={() => setShowPlanoModal(false)} onSelect={selecionado => {
          setPlano(selecionado);
          setShowPlanoModal(false);
        }} />
      , document.body)}

      {showVeiculoModal && createPortal(
        <VeiculoLookupModal
          transportadoraId={form.transportadoraId}
          onClose={() => setShowVeiculoModal(false)}
          onSelect={(_, placa) => {
            setForm({ ...form, placaVeiculo: placa });
            setShowVeiculoModal(false);
          }}
        />
      , document.body)}

      {descontoFocado !== null && descontoTooltipPos && produtos[descontoFocado] && createPortal(
        <div
          className="discount-tooltip"
          data-placement={descontoTooltipPos.placement}
          role="tooltip"
          style={{
            left: descontoTooltipPos.left,
            top: descontoTooltipPos.top,
            transform: descontoTooltipPos.placement === 'top' ? 'translate(-50%, -100%)' : 'translateX(-50%)',
          }}
        >
          <span>Inteiro = percentual. Use vírgula para reais.</span>
          {produtos[descontoFocado].descontoEntrada.trim() && (() => {
            const produto = produtos[descontoFocado];
            const calculo = calcularLinhaProduto(produto.quantidade, produto.precoUnit, produto.descontoEntrada);
            return (
              <>
                <strong>{produto.descontoEntrada.includes(',') ? 'Valor informado' : 'Percentual informado'}: {produto.descontoEntrada.includes(',') ? `R$ ${calculo.descontoUnit.toFixed(2).replace('.', ',')}` : `${calculo.descontoPercentual.toFixed(2).replace('.', ',')}%`}</strong>
                <span>Equivale a {produto.descontoEntrada.includes(',') ? `${calculo.descontoPercentual.toFixed(2).replace('.', ',')}%` : `R$ ${calculo.descontoUnit.toFixed(2).replace('.', ',')}`}</span>
              </>
            );
          })()}
        </div>,
        document.body,
      )}

    </>
  );
}
