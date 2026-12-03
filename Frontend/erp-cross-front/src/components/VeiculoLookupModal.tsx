import { useState, useEffect } from 'react';
import { X, Search, Plus } from 'lucide-react';
import { VeiculoService } from '../services/veiculoService';
import type { VeiculoCreate, VeiculoView } from '../types/entities';
import VeiculoCreateModal from './VeiculoCreateModal';
import '../pages/PaisesPage.css';

interface Props {
  onSelect: (id: number, placa: string, modelo: string, marca: string, ano: number | null) => void;
  onClose: () => void;
  zBase?: number;
  onCreateDraft?: (veiculo: VeiculoCreate) => string | undefined;
  nomeTransportadoraPendente?: string;
  transportadoraId?: number;
}

export default function VeiculoLookupModal({ onSelect, onClose, zBase = 1000, onCreateDraft, nomeTransportadoraPendente, transportadoraId }: Props) {
  const [all, setAll] = useState<VeiculoView[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    const consulta = transportadoraId ? VeiculoService.getByTransportadora(transportadoraId) : VeiculoService.getAll();
    consulta
      .then(res => setAll(res.data))
      .catch(() => setError('Não foi possível carregar os veículos.'))
      .finally(() => setLoading(false));
  }, [transportadoraId]);

  const active = all.filter(v => v.ativo);
  const filtered = search
    ? active.filter(v =>
        v.placa.toLowerCase().includes(search.toLowerCase()) ||
        v.modelo.toLowerCase().includes(search.toLowerCase()) ||
        (v.marca ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : active;

  function handleDraft(veiculo: VeiculoCreate) {
    if (loading || error) return 'Não foi possível verificar as placas cadastradas. Tente novamente.';
    const placa = veiculo.placa.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!placa) return 'Informe uma placa válida para o veículo.';
    if (all.some(v => v.placa.toUpperCase().replace(/[^A-Z0-9]/g, '') === placa))
      return 'Já existe um veículo cadastrado com esta placa.';
    return onCreateDraft?.(veiculo);
  }

  function handleCreated(id: number, placa: string, modelo: string, marca: string, ano: number | null) {
    setShowCreate(false);
    onSelect(id, placa, modelo, marca, ano);
  }

  return (
    <>
      <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
        <div className="modal modal-lookup" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Selecionar Veículo</h2>
            <button className="modal-close" onClick={onClose}><X size={18} /></button>
          </div>
          <div className="modal-body lookup-modal-body">
            <div className="lookup-search-bar">
              <Search size={15} className="lookup-search-icon" />
              <input
                type="text"
                placeholder={onCreateDraft ? 'Pesquisar por modelo ou marca...' : 'Pesquisar por placa, modelo ou marca...'}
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
                      {!onCreateDraft && <th>PLACA</th>}
                      <th>MODELO</th>
                      <th>MARCA</th>
                      <th>ANO</th>
                      <th style={{ width: 110 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(v => (
                      <tr key={v.vinculoId ?? v.id}>
                        {!onCreateDraft && <td className="col-name" style={{ fontWeight: 'bold' }}>{v.placa}</td>}
                        <td>{v.modelo}</td>
                        <td>{v.marca}</td>
                        <td style={{ textAlign: 'center' }}>{v.ano}</td>
                        <td>
                          <button className="btn-select" onClick={() => onSelect(v.id, v.placa, v.modelo, v.marca ?? '', v.ano ?? null)}>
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
              <Plus size={15} /> Novo Veículo
            </button>
            <button className="btn-secondary" type="button" onClick={onClose}>Fechar</button>
          </div>
        </div>
      </div>
      {showCreate && (
        <VeiculoCreateModal
          onCreated={onCreateDraft ? undefined : handleCreated}
          onDraft={onCreateDraft ? handleDraft : undefined}
          nomeTransportadoraPendente={nomeTransportadoraPendente}
          defaultTransportadoraId={transportadoraId}
          onClose={() => setShowCreate(false)}
          zBase={zBase + 100}
        />
      )}
    </>
  );
}
