import MarcaFormPage from '../pages/MarcaFormPage';
import CadastroFormModal from './CadastroFormModal';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function MarcaCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Nova Marca" onClose={onClose} zBase={zBase} maxWidth={400}>
      <MarcaFormPage onClose={onClose} onCreated={onCreated} />
    </CadastroFormModal>
  );
}
