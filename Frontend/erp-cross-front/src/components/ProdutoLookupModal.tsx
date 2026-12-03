import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, Plus } from 'lucide-react';
import { ProdutoService } from '../services/produtoService';
import type { ProdutoView } from '../types/entities';
import ProdutoFormPage from '../pages/ProdutoFormPage';
import '../pages/PaisesPage.css';

interface Props {
  onSelect: (id: number, nomeProduto: string, unidadeId?: number, nomeUnidade?: string, precoVenda?: number, custoCompra?: number) => void;
  onClose: () => void;
  tipo?: 'compra' | 'venda'; // 'compra' para mostrar custoCompra, 'venda' para mostrar precoVenda
  zBase?: number;
}

export default function ProdutoLookupModal({ onSelect, onClose, tipo = 'venda', zBase = 1000 }: Props) {
  const [all, setAll] = useState<ProdutoView[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  function load() {
    setLoading(true);
    ProdutoService.getAll()
      .then(res => setAll(res.data.filter(p => p.ativo)))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  const filtered = search
    ? all.filter(p => 
        p.nomeProduto.toLowerCase().includes(search.toLowerCase()) ||
        (p.codigoBarras && p.codigoBarras.toLowerCase().includes(search.toLowerCase()))
      )
    : all;

  return (
    <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
      <div className="modal modal-lookup" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Selecionar Produto</h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body lookup-modal-body">
          <div className="lookup-search-bar">
            <Search size={15} className="lookup-search-icon" />
            <input
              type="text"
              placeholder="Pesquisar por nome ou código de barras..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          {loading ? (
            <div className="table-loading">Carregando...</div>
          ) : filtered.length === 0 ? (
            <div className="table-empty">Nenhum produto encontrado.</div>
          ) : (
            <div className="lookup-table-wrap lookup-table-wrap-produto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PRODUTO</th>
                    <th style={{ width: 100 }}>{tipo === 'venda' ? 'ESTOQUE' : 'COD. BARRAS'}</th>
                    <th style={{ width: 100 }}>PREÇO</th>
                    <th style={{ width: 110 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.id}>
                      <td className="col-name">{p.nomeProduto}</td>
                      <td>{tipo === 'venda' ? p.estoque.toLocaleString('pt-BR') : (p.codigoBarras || '—')}</td>
                      <td>R$ {Number(tipo === 'compra' ? p.custoCompra : p.precoVenda).toFixed(2).replace('.', ',')}</td>
                      <td>
                        <button 
                          className="btn-select" 
                          onClick={() => onSelect(p.id, p.nomeProduto, p.unidadeId, p.nomeUnidade, p.precoVenda, p.custoCompra)}
                        >
                          Selecionar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-primary" type="button" onClick={() => setShowCreateModal(true)}>
            <Plus size={16} /> Nova Produto
          </button>
          <button className="btn-secondary" type="button" onClick={onClose}>Fechar</button>
        </div>
      </div>

      {showCreateModal && createPortal(
        <div className="modal-overlay" style={{ zIndex: zBase + 100 }} onClick={() => setShowCreateModal(false)}>
          <div className="modal modal-form-page" style={{ maxWidth: 640 }} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Novo Produto</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={() => setShowCreateModal(false)}><X size={18} /></button>
            </div>
            <div className="account-page-modal-body">
              <ProdutoFormPage
                onCreated={(id, nomeProduto, unidadeId, nomeUnidade, precoVenda, custoCompra) => {
                  onSelect(id, nomeProduto, unidadeId, nomeUnidade, precoVenda, custoCompra);
                  setShowCreateModal(false);
                }}
                onClose={() => setShowCreateModal(false)}
                lookupZBase={zBase + 101}
              />
            </div>
          </div>
        </div>
      , document.body)}
    </div>
  );
}
