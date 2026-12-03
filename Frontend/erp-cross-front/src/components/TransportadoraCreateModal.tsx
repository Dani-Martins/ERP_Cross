import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import TransportadoraFormPage from '../pages/TransportadoraFormPage';
import '../pages/PaisesPage.css';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function TransportadoraCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return createPortal(
    <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
      <div className="modal modal-form-page" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Nova Transportadora</h2>
          <button className="modal-close" type="button" aria-label="Fechar" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="account-page-modal-body">
          <TransportadoraFormPage onClose={onClose} onCreated={onCreated} lookupZBase={zBase + 1} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
