import CidadeFormPage from '../pages/CidadeFormPage';
import CadastroFormModal from './CadastroFormModal';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function CidadeCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Nova Cidade" onClose={onClose} zBase={zBase} maxWidth={720}>
      <CidadeFormPage onClose={onClose} onCreated={onCreated} lookupZBase={zBase + 1} />
    </CadastroFormModal>
  );
}
