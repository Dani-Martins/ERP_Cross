import { useState, useEffect } from 'react';
import { X, Search, Plus } from 'lucide-react';
import { CategoriaService } from '../services/categoriaService';
import type { CategoriaView } from '../types/entities';
import CategoriaCreateModal from './CategoriaCreateModal';
import '../pages/PaisesPage.css';

interface Props {
  onSelect: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function CategoriaLookupModal({ onSelect, onClose, zBase = 1000 }: Props) {
  const [all, setAll] = useState<CategoriaView[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    CategoriaService.getAll()
      .then(res => setAll(res.data.filter(c => c.ativo)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = search
    ? all.filter(c =>
        c.nomeCategoria.toLowerCase().includes(search.toLowerCase())
      )
    : all;

  function handleCreated(id: number, nome: string) {
    setShowCreate(false);
    onSelect(id, nome);
  }

  return (
    <>
      <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
      <div className="modal modal-lookup modal-classificacao-lookup" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Selecionar Categoria</h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body lookup-modal-body">
          <div className="lookup-search-bar">
            <Search size={15} className="lookup-search-icon" />
            <input
              type="text"
              placeholder="Pesquisar por nome..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          {loading ? (
            <div className="table-loading">Carregando...</div>
          ) : filtered.length === 0 ? (
            <div className="table-empty">Nenhuma categoria encontrada.</div>
          ) : (
            <div className="lookup-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>CATEGORIA</th>
                    <th style={{ width: 110 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.id}>
                      <td className="col-name">{c.nomeCategoria}</td>
                      <td>
                        <button className="btn-select" onClick={() => onSelect(c.id, c.nomeCategoria)}>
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
          <button className="btn-primary" type="button" onClick={() => setShowCreate(true)}>
            <Plus size={15} /> Nova Categoria
          </button>
          <button className="btn-secondary" type="button" onClick={onClose}>Fechar</button>
        </div>
      </div>
    </div>
    {showCreate && (
      <CategoriaCreateModal
        onCreated={handleCreated}
        onClose={() => setShowCreate(false)}
        zBase={zBase + 100}
      />
    )}
  </>);
}
