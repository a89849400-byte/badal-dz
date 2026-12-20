import { useAuth } from '../context/AuthContext';
import { MorphModal } from './MorphModal';
import { AuthForms } from './AuthForms';

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal } = useAuth();

  return (
    <MorphModal open={authModalOpen} onClose={closeAuthModal} size="md">
      <div className="p-5 sm:p-7">
        <AuthForms initialMode={authModalMode} />
      </div>
    </MorphModal>
  );
}
