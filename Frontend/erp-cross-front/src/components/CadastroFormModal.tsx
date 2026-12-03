import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import '../pages/PaisesPage.css';

interface Props {
  title: string;
  onClose: () => void;
  zBase: number;
  maxWidth: number;
  children: ReactNode;
}

export default function CadastroFormModal({ title, onClose, zBase, maxWidth, children }: Props) {
  return createPortal(
    <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
      <div className="modal modal-form-page" style={{ maxWidth }} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close" type="button" aria-label="Fechar" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="account-page-modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
