import CategoriaFormPage from '../pages/CategoriaFormPage';
import CadastroFormModal from './CadastroFormModal';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function CategoriaCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Nova Categoria" onClose={onClose} zBase={zBase} maxWidth={400}>
      <CategoriaFormPage onClose={onClose} onCreated={onCreated} />
    </CadastroFormModal>
  );
}
