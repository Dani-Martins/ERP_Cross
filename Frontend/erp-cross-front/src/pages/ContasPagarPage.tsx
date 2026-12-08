import { useEffect, useRef, useState } from 'react';
import { TrendingDown, Eye, CheckCircle, Plus, Search, X } from 'lucide-react';
import { ContaPagarService } from '../services/contasService';
import type { ContaPagarParcela, ContaPagarView } from '../types/entities';
import ContaPagarFormPage from './ContaPagarFormPage';
import ContaPagarViewPage from './ContaPagarViewPage';
import './PaisesPage.css';

type ContaPagarLinha = { conta: ContaPagarView; parcela: ContaPagarParcela };

function fmtData(s?: string | null) {
  if (!s) return '—';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  return s.substring(0, 10).split('-').reverse().join('/');
}

function hojeLocal() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().substring(0, 10);
}

export default function ContasPagarPage() {
  const [parcelas, setParcelas] = useState<ContaPagarLinha[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'aberto' | 'finalizado' | 'cancelado' | 'todos'>('todos');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const loadId = useRef(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [paymentAction, setPaymentAction] = useState<ContaPagarLinha | null>(null);
  const [paymentActioning, setPaymentActioning] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentQuote, setPaymentQuote] = useState<{ data: string; valor: number } | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  async function load() {
    const requestId = ++loadId.current;
    setLoading(true);
    setLoadError('');
    try {
      await ContaPagarService.sincronizarNotas();
      const res = await ContaPagarService.getAll();
      const rows = await Promise.all(res.data.map(async conta => {
        const parcelasConta = await ContaPagarService.getParcelas(conta.id);
        return parcelasConta.data.map(parcela => ({ conta, parcela }));
      }));
      if (requestId !== loadId.current) return;
      setParcelas(rows.flat());
    } catch {
      if (requestId === loadId.current) setLoadError('Não foi possível sincronizar ou carregar as contas a pagar e suas parcelas.');
    } finally {
      if (requestId === loadId.current) setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!paymentAction) return;
    let active = true;
    const data = hojeLocal();
    setPaymentQuote(null);
    setPaymentError('');
    setLoadingQuote(true);
    ContaPagarService.valorPagamento(paymentAction.parcela.id, data)
      .then(res => { if (active) setPaymentQuote({ data, valor: res.data.valor }); })
      .catch(() => { if (active) setPaymentError('Não foi possível calcular o valor para pagamento. Feche e tente novamente.'); })
      .finally(() => { if (active) setLoadingQuote(false); });
    return () => { active = false; };
  }, [paymentAction]);

  function closeCreateModal() {
    setShowCreateModal(false);
    void load();
  }

  function closeViewModal() {
    setViewingId(null);
    void load();
  }

  const filtered = parcelas.filter(({ conta, parcela }) => {
    const matchSearch = !search ||
      conta.id.toString().includes(search.trim()) ||
      parcela.id.toString().includes(search.trim()) ||
      (conta.nomeFornecedor ?? '').toLowerCase().includes(search.toLowerCase()) ||
      conta.numeroNota.toLowerCase().includes(search.toLowerCase()) ||
      conta.modelo.toLowerCase().includes(search.toLowerCase()) ||
      conta.serie.toLowerCase().includes(search.toLowerCase());
    const contaStatus = parcela.cancelada ? 'CANCELADO' : parcela.pago ? 'FINALIZADO' : 'ABERTO';
    const matchStatus =
      statusFilter === 'todos' ||
      (statusFilter === 'aberto' && contaStatus === 'ABERTO') ||
      (statusFilter === 'finalizado' && contaStatus === 'FINALIZADO') ||
      (statusFilter === 'cancelado' && contaStatus === 'CANCELADO');

    return matchSearch && matchStatus;
  });
  const contasComLacunas = new Set(
    parcelas.filter(({ conta, parcela }) => parcela.numParcela > conta.numParcela).map(({ conta }) => conta.id),
  );

  async function handlePayment() {
    if (!paymentAction || !paymentQuote) return;
    if (paymentQuote.data !== hojeLocal()) {
      setPaymentError('A data mudou. Feche e abra a confirmação novamente.');
      return;
    }
    setPaymentActioning(true);
    try {
      await ContaPagarService.pagarParcela(paymentAction.parcela.id, paymentQuote.data, paymentQuote.valor);
      setPaymentAction(null);
      await load();
    } catch (err) {
      console.error('Erro ao pagar parcela:', err);
      const apiError = err as { response?: { data?: { message?: string } } };
      setPaymentError(apiError.response?.data?.message ?? 'Não foi possível registrar o pagamento. A parcela pode já estar encerrada.');
    } finally {
      setPaymentActioning(false);
    }
  }

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <div className="page-title-area">
            <TrendingDown size={24} className="page-title-icon" />
            <h1 className="page-title">Contas a Pagar</h1>
            <span className="page-badge">{loading || loadError ? '—' : filtered.length}</span>
          </div>
          <div className="page-actions">
            <div className="filter-select-group">
              <label htmlFor="statusFilter">Status</label>
              <select
                id="statusFilter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'aberto' | 'finalizado' | 'cancelado' | 'todos')}
              >
                <option value="todos">Todos</option>
                <option value="aberto">Aberto</option>
                <option value="finalizado">Finalizado</option>
                <option value="cancelado">Cancelado</option>
              </select>
            </div>
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                placeholder="Buscar por ID, fornecedor ou nº nota..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button className="search-clear" onClick={() => setSearch('')}>
                  <X size={14} />
                </button>
              )}
            </div>
            <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
              <Plus size={16} /> Nova Conta
            </button>
          </div>
        </div>

        <div className="table-card">
          {loading ? (
            <div className="table-loading">Carregando...</div>
          ) : loadError ? (
            <div className="table-empty" role="alert">{loadError} <button type="button" className="btn-secondary" onClick={() => void load()}>Tentar novamente</button></div>
          ) : filtered.length === 0 ? (
            <div className="table-empty">
              {search ? 'Nenhuma conta encontrada para a busca.' : 'Nenhuma conta cadastrada.'}
            </div>
          ) : (
            <table className="data-table contas-pagar-table">
              <thead>
                <tr>
                  <th>Modelo</th>
                  <th>Série</th>
                  <th>Nº Nota</th>
                  <th>Fornecedor</th>
                  <th>Parcela</th>
                  <th>Valor no prazo / base</th>
                  <th>Vencimento</th>
                  <th>Pagamento</th>
                  <th>Cancelamento</th>
                  <th className="col-actions">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(({ conta, parcela }) => {
                  const encerrada = parcela.pago || parcela.cancelada;
                  return (
                  <tr key={parcela.id} className={parcela.cancelada ? 'conta-parcela-cancelada' : parcela.pago ? 'conta-parcela-paga' : undefined}>
                    <td>{conta.modelo || '—'}</td>
                    <td>{conta.serie || '—'}</td>
                    <td className="col-name">{conta.numeroNota}</td>
                    <td>{conta.nomeFornecedor ?? '—'}</td>
                    <td>{contasComLacunas.has(conta.id) ? parcela.numParcela : `${parcela.numParcela}/${conta.numParcela}`}</td>
                    <td>{(parcela.valorNoPrazo ?? parcela.valorParcela).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                    <td>{fmtData(parcela.dataVencimento)}</td>
                    <td>{fmtData(parcela.dataPagamento)}</td>
                    <td>{fmtData(parcela.dataCancelamento)}</td>
                    <td className="col-actions">
                      <button
                        className="btn-icon btn-view"
                        title="Visualizar"
                        onClick={() => setViewingId(conta.id)}
                      >
                        <Eye size={15} />
                      </button>
                      {!encerrada && (
                        <>
                          <button className="btn-icon btn-success" title="Confirmar pagamento" onClick={() => setPaymentAction({ conta, parcela })}>
                            <CheckCircle size={15} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {paymentAction !== null && (
        <div className="modal-overlay" onClick={() => { if (!paymentActioning) setPaymentAction(null); }}>
          <div className="modal modal-sm" onClick={(ev) => ev.stopPropagation()}>
            <div className="modal-header">
              <h2>Confirmar Pagamento</h2>
              <button className="modal-close" disabled={paymentActioning} onClick={() => setPaymentAction(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p>Confirmar o pagamento irreversível da parcela {paymentAction.parcela.numParcela} da nota {paymentAction.conta.numeroNota}?</p>
              {loadingQuote ? <p>Calculando valor...</p> : paymentQuote && (
                <p>Valor para pagamento em {fmtData(paymentQuote.data)}: <strong>{paymentQuote.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></p>
              )}
              <p>Após confirmar, não será possível desfazer o pagamento.</p>
              {paymentAction.conta.notaCompraId != null && <p>Em atraso, o desconto de pontualidade é retirado e a multa é aplicada sobre o valor base.</p>}
              {paymentError && <p className="form-error">{paymentError}</p>}
            </div>
            <div className="modal-footer">
              <button
                className="btn-primary"
                onClick={handlePayment}
                disabled={paymentActioning || loadingQuote || !paymentQuote}
              >
                {paymentActioning ? 'Processando...' : 'Confirmar Pagamento'}
              </button>
              <button className="btn-secondary" disabled={paymentActioning} onClick={() => setPaymentAction(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {(showCreateModal || viewingId !== null) && (
        <div className="modal-overlay account-page-modal-overlay">
          <div className="modal account-page-modal" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>{viewingId !== null ? 'Visualizar Conta a Pagar' : 'Nova Conta a Pagar'}</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={viewingId !== null ? closeViewModal : closeCreateModal}>
                <X size={20} />
              </button>
            </div>
            <div className="account-page-modal-body">
              {viewingId !== null && <ContaPagarViewPage contaId={viewingId} onClose={closeViewModal} />}
              {showCreateModal && <ContaPagarFormPage onClose={closeCreateModal} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
