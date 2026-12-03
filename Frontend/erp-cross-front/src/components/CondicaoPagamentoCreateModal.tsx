import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import CondicaoPagamentoFormPage from '../pages/CondicaoPagamentoFormPage';
import '../pages/PaisesPage.css';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function CondicaoPagamentoCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return createPortal(
    <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
      <div className="modal modal-form-page" style={{ maxWidth: 700 }} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Nova Condição de Pagamento</h2>
          <button className="modal-close" type="button" aria-label="Fechar" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="account-page-modal-body">
          <CondicaoPagamentoFormPage onClose={onClose} onCreated={onCreated} lookupZBase={zBase + 1} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
