import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import CargoFormPage from '../pages/CargoFormPage';
import '../pages/PaisesPage.css';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function CargoCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return createPortal(
    <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
      <div className="modal modal-form-page" style={{ maxWidth: 500 }} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Novo Cargo</h2>
          <button className="modal-close" type="button" aria-label="Fechar" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="account-page-modal-body">
          <CargoFormPage onClose={onClose} onCreated={onCreated} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
