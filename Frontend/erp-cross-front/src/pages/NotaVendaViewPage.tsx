import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { NotaVendaItemService, NotaVendaService } from '../services/notaVendaService';
import type { NotaVendaItemView, NotaVendaView } from '../types/entities';
import './PaisesPage.css';

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
}

interface NotaVendaKey {
  numeroNota: string;
  modelo: string;
  serie: string;
  clienteId: number;
}

export default function NotaVendaViewPage({ notaKey, onClose }: { notaKey?: NotaVendaKey; onClose?: () => void } = {}) {
  const routeParams = useParams<{
    numeroNota: string;
    modelo: string;
    serie: string;
    clienteId: string;
  }>();
  const numeroNota = notaKey?.numeroNota ?? routeParams.numeroNota;
  const modelo = notaKey?.modelo ?? routeParams.modelo;
  const serie = notaKey?.serie ?? routeParams.serie;
  const clienteId = notaKey?.clienteId.toString() ?? routeParams.clienteId;

  const navigate = useNavigate();

  const [nota, setNota] = useState<NotaVendaView | null>(null);
  const [produtos, setProdutos] = useState<NotaVendaItemView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    NotaVendaService.getByKey(
      numeroNota!,
      modelo!,
      serie!,
      Number(clienteId)
    )
      .then(async r => {
        setNota(r.data);
        const itens = await NotaVendaItemService.getByNota(
          numeroNota!,
          modelo!,
          serie!,
          Number(clienteId)
        );
        setProdutos(itens.data.filter(item => item.ativo));
      })
      .catch(() => navigate('/notas-venda'))
      .finally(() => setLoading(false));
  }, [numeroNota, modelo, serie, clienteId, navigate]);

  if (loading) {
    return (
      <div className="page-container">
        <div className="table-loading">Carregando...</div>
      </div>
    );
  }

  if (!nota) return null;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <FileText size={24} className="page-title-icon" />
          <h1 className="page-title">Visualizar Nota de Venda</h1>
        </div>
      </div>

      <div className="form-card">
        <div className="form-page">

          {/* Dados da Nota */}
          <div className="form-section">
            <h2 className="form-section-title">Dados da Nota</h2>
            <div className="form-row">
              <div className="view-group">
                <span className="view-label">Número</span>
                <span className="view-value">{nota.numeroNota}</span>
              </div>
              <div className="view-group">
                <span className="view-label">Modelo</span>
                <span className="view-value">{nota.modelo}</span>
              </div>
              <div className="view-group">
                <span className="view-label">Série</span>
                <span className="view-value">{nota.serie}</span>
              </div>
            </div>
            <div className="form-row">
              <div className="view-group">
                <span className="view-label">Data de Emissão</span>
                <span className="view-value">{formatDate(nota.dataEmissao)}</span>
              </div>
            </div>
          </div>

          {/* Cliente e Pagamento */}
          <div className="form-section">
            <h2 className="form-section-title">Cliente e Pagamento</h2>
            <div className="view-group">
              <span className="view-label">Cliente</span>
              <span className="view-value">{nota.nomeCliente ?? '—'}</span>
            </div>
            <div className="view-group">
              <span className="view-label">Condição de Pagamento</span>
              <span className="view-value">{nota.nomeCondicaoPagamento ?? '—'}</span>
            </div>
            <div className="form-row">
              <div className="view-group">
                <span className="view-label">Transportadora</span>
                <span className="view-value">{nota.nomeTransportadora ?? '—'}</span>
              </div>
              <div className="view-group">
                <span className="view-label">Tipo de Frete</span>
                <span className="view-value">{nota.tipoFrete ?? '—'}</span>
              </div>
            </div>
            <div className="view-group">
              <span className="view-label">Placa do Veículo</span>
              <span className="view-value">{nota.placaVeiculo || '—'}</span>
            </div>
          </div>

          {nota.planoId && <div className="form-section">
            <h2 className="form-section-title">Plano</h2>
            <div className="view-group"><span className="view-label">Plano vendido</span><span className="view-value">{nota.planoId} - {nota.nomePlano}</span></div>
            <div className="form-row plano-fields-row">
              <div className="view-group"><span className="view-label">Duração</span><span className="view-value">{nota.duracaoPlanoMeses} {nota.duracaoPlanoMeses === 1 ? 'mês' : 'meses'}</span></div>
              <div className="view-group"><span className="view-label">Valor</span><span className="view-value">{nota.valorPlano?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>
            </div>
          </div>}

          {/* Produtos da Nota */}
          <div className="form-section">
            <h2 className="form-section-title">Produtos</h2>
            {produtos.length === 0 ? (
              <p>Nenhum produto informado nesta nota.</p>
            ) : (
              <div className="lookup-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Produto</th>
                      <th>Quantidade</th>
                      <th>Preço unitário</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {produtos.map(item => (
                      <tr key={item.produtoId}>
                        <td>{item.nomeProduto ?? `Produto ${item.produtoId}`}</td>
                        <td>{item.quantidade}</td>
                        <td>{item.precoUnit.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                        <td>{item.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Valores */}
          <div className="form-section">
            <h2 className="form-section-title">Valores</h2>
            <div className="form-row">
              <div className="view-group">
                <span className="view-label">Total dos Produtos</span>
                <span className="view-value">
                  {nota.totalProdutos.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
              <div className="view-group">
                <span className="view-label">Valor do Frete</span>
                <span className="view-value">
                  {nota.valorFrete.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
              <div className="view-group">
                <span className="view-label">Desconto</span>
                <span className="view-value">
                  {nota.desconto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            </div>
            <div className="view-group">
              <span className="view-label">Total a Pagar</span>
              <span className="view-value">
                {nota.totalPagar.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
          </div>

          {/* Informações Adicionais */}
          <div className="form-section">
            <h2 className="form-section-title">Informações Adicionais</h2>
            <div className="view-group">
              <span className="view-label">Observação</span>
              <span className="view-value" style={{ whiteSpace: 'pre-wrap' }}>
                {nota.observacao || '—'}
              </span>
            </div>
            <div className="view-group">
              <span className="view-label">Ativo</span>
              <span className={`status-badge ${nota.ativo ? 'status-active' : 'status-inactive'}`}>
                {nota.ativo ? 'Sim' : 'Não'}
              </span>
            </div>
          </div>

          {/* Informações do Sistema */}
          <div className="form-section view-dates">
            <h2 className="form-section-title">Informações do Sistema</h2>
            <div className="form-row">
              <div className="view-group">
                <span className="view-label">Criado em</span>
                <span className="view-value view-muted">{formatDate(nota.dataCriacao)}</span>
              </div>
              <div className="view-group">
                <span className="view-label">Atualizado em</span>
                <span className="view-value view-muted">{formatDate(nota.dataAtualizacao)}</span>
              </div>
            </div>
          </div>

          <div className="form-page-footer">
            <button className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/notas-venda')}>
              {onClose ? 'Fechar' : 'Voltar'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}