import { useState, useEffect } from 'react';
import { X, Search, Plus } from 'lucide-react';
import type { VeiculoView } from '../types/entities';
import { VeiculoService } from '../services/veiculoService';
import VeiculoCreateModal from './VeiculoCreateModal';
import '../pages/PaisesPage.css';

interface Props {
  transportadoraId: number;
  onSelect: (id: number, modelo: string, marca: string, ano: number | null) => void;
  onCreated: (id: number, placa: string, modelo: string, marca: string, ano: number | null) => void;
  onClose: () => void;
  zBase?: number;
}

export default function VeiculosByTransportadoraLookupModal({
  transportadoraId,
  onSelect,
  onCreated,
  onClose,
  zBase = 1000
}: Props) {
  const [all, setAll] = useState<VeiculoView[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    VeiculoService.getAll()
      .then(res => setAll(res.data.filter(v => v.ativo)))
      .catch(() => setError('Não foi possível carregar os veículos.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = search
    ? all.filter(v =>
        v.modelo.toLowerCase().includes(search.toLowerCase()) ||
        v.marca?.toLowerCase().includes(search.toLowerCase())
      )
    : all;

  function handleCreated(id: number, placa: string, modelo: string, marca: string, ano: number | null) {
    setShowCreate(false);
    onCreated(id, placa, modelo, marca, ano);
  }

  return (
    <>
      <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
        <div className="modal modal-lookup" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Selecionar Veículo</h2>
            <button className="modal-close" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
          <div className="modal-body lookup-modal-body">
            <div className="lookup-search-bar">
              <Search size={15} className="lookup-search-icon" />
              <input
                type="text"
                placeholder="Pesquisar por modelo ou marca..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                autoFocus
              />
            </div>
            {loading ? (
              <div className="table-loading">Carregando...</div>
            ) : error ? (
              <div className="table-empty" role="alert">{error}</div>
            ) : filtered.length === 0 ? (
              <div className="table-empty">Nenhum veículo encontrado.</div>
            ) : (
              <div className="lookup-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>MODELO</th>
                      <th>MARCA</th>
                      <th>ANO</th>
                      <th style={{ width: 110 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(v => (
                      <tr key={v.id}>
                        <td>{v.modelo}</td>
                        <td>{v.marca || '—'}</td>
                        <td style={{ textAlign: 'center' }}>{v.ano}</td>
                        <td>
                          <button
                            className="btn-select"
                            onClick={() =>
                              onSelect(v.id, v.modelo, v.marca ?? '', v.ano ?? null)
                            }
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
            <button
              className="btn-primary"
              type="button"
              onClick={() => setShowCreate(true)}
            >
              <Plus size={15} /> Novo Veículo
            </button>
            <button className="btn-secondary" type="button" onClick={onClose}>
              Fechar
            </button>
          </div>
        </div>
      </div>

      {showCreate && (
        <VeiculoCreateModal
          defaultTransportadoraId={transportadoraId}
          onClose={() => setShowCreate(false)}
          onCreated={handleCreated}
          zBase={zBase + 100}
        />
      )}
    </>
  );
}
