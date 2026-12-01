import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { PlanoService } from '../services/planoService';
import type { PlanoView } from '../types/entities';
import '../pages/PaisesPage.css';

export default function PlanoLookupModal({ onSelect, onClose }: { onSelect: (plano: PlanoView) => void; onClose: () => void }) {
  const [planos, setPlanos] = useState<PlanoView[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    setError('');
    PlanoService.getAll()
      .then(res => setPlanos(res.data.filter(plano => plano.ativo)))
      .catch(() => setError('Não foi possível carregar os planos.'))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  const filtered = planos.filter(plano => plano.id.toString().includes(search) ||
    plano.nomePlano.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lookup" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2>Selecionar Plano</h2><button className="modal-close" onClick={onClose} aria-label="Fechar"><X size={18} /></button></div>
        <div className="modal-body lookup-modal-body">
          <div className="lookup-search-bar"><Search size={15} className="lookup-search-icon" /><input placeholder="Pesquisar por ID ou nome..." value={search} onChange={e => setSearch(e.target.value)} autoFocus /></div>
          {loading ? <div className="table-loading">Carregando...</div> : error ? (
            <div className="table-empty" role="alert">{error} <button type="button" className="btn-secondary" onClick={load}>Tentar novamente</button></div>
          ) : filtered.length === 0 ? <div className="table-empty">Nenhum plano encontrado.</div> : (
            <div className="lookup-table-wrap"><table className="data-table">
              <thead><tr><th>CÓDIGO</th><th>PLANO</th><th>DURAÇÃO</th><th>VALOR</th><th></th></tr></thead>
              <tbody>{filtered.map(plano => <tr key={plano.id}>
                <td>{plano.id}</td><td>{plano.nomePlano}</td><td>{plano.duracaoMeses} {plano.duracaoMeses === 1 ? 'mês' : 'meses'}</td>
                <td>{plano.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                <td><button type="button" className="btn-select" onClick={() => onSelect(plano)}>Selecionar</button></td>
              </tr>)}</tbody>
            </table></div>
          )}
        </div>
        <div className="modal-footer"><button type="button" className="btn-secondary" onClick={onClose}>Fechar</button></div>
      </div>
    </div>
  );
}
