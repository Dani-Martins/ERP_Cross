import PaisFormPage from '../pages/PaisFormPage';
import CadastroFormModal from './CadastroFormModal';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function PaisCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Novo País" onClose={onClose} zBase={zBase} maxWidth={540}>
      <PaisFormPage onClose={onClose} onCreated={onCreated} />
    </CadastroFormModal>
  );
}
