import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Pencil, Star } from 'lucide-react';
import { PlanoService } from '../services/planoService';
import type { PlanoView } from '../types/entities';
import { formatDate } from '../utils/formatting';
import './PaisesPage.css';

export default function PlanoViewPage({ planoId, onClose, onEdit }: { planoId?: number; onClose?: () => void; onEdit?: (id: number) => void } = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = planoId?.toString() ?? routeParams.id;
  const navigate = useNavigate();
  const [plano, setPlano] = useState<PlanoView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    PlanoService.getById(Number(id))
      .then(res => setPlano(res.data))
      .catch(() => setError('Não foi possível carregar o plano. Feche e tente novamente.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page-container"><div className="table-loading">Carregando...</div></div>;
  if (error || !plano) return <div className="page-container"><p className="form-error" role="alert">{error}</p><button className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/planos')}>Fechar</button></div>;

  return (
    <div className="page-container">
      <div className="page-header"><div className="page-title-area"><Star size={24} className="page-title-icon" /><h1 className="page-title">Visualizar Plano</h1></div></div>
      <div className="form-card"><div className="form-page">
        <div className="form-section">
          <h2 className="form-section-title">Dados do Plano</h2>
          <div className="view-group"><span className="view-label">Código</span><span className="view-value">{plano.id}</span></div>
          <div className="view-group"><span className="view-label">Plano</span><span className="view-value">{plano.nomePlano}</span></div>
          <div className="form-row plano-fields-row">
            <div className="view-group"><span className="view-label">Duração</span><span className="view-value">{plano.duracaoMeses} {plano.duracaoMeses === 1 ? 'mês' : 'meses'}</span></div>
            <div className="view-group"><span className="view-label">Valor de referência</span><span className="view-value">{plano.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>
          </div>
          <div className="view-group"><span className="view-label">Status</span><span className={`status-badge ${plano.ativo ? 'status-active' : 'status-inactive'}`}>{plano.ativo ? 'Ativo' : 'Inativo'}</span></div>
        </div>
        <div className="form-section view-dates">
          <h2 className="form-section-title">Informações do Sistema</h2>
          <div className="form-row plano-fields-row">
            <div className="view-group"><span className="view-label">Criado em</span><span className="view-value view-muted">{formatDate(plano.dataCriacao)}</span></div>
            <div className="view-group"><span className="view-label">Atualizado em</span><span className="view-value view-muted">{formatDate(plano.dataAtualizacao)}</span></div>
          </div>
        </div>
        <div className="form-page-footer">
          <button className="btn-primary" onClick={() => onEdit ? onEdit(plano.id) : navigate(`/planos/editar/${plano.id}`)}><Pencil size={15} /> Editar</button>
          <button className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/planos')}>{onClose ? 'Fechar' : 'Voltar'}</button>
        </div>
      </div></div>
    </div>
  );
}
