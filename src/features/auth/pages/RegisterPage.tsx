import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ROUTES, destinoAlIngresar } from '@/routes/paths';
import { useAuth } from '../hooks/useAuth';
import { RegisterForm } from '../components/RegisterForm';
import { MarcoAcceso } from '../components/MarcoAcceso';

export function RegisterPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();

  // Si ya hay sesión activa no tiene sentido registrarse.
  if (usuario) {
    return <Navigate to={destinoAlIngresar(usuario.roles)} replace />;
  }

  const onSuccess = () => {
    toast.success('Cuenta creada. Te enviamos un email para verificarla antes de iniciar sesión.');
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <MarcoAcceso subtitulo="Creá tu cuenta" ancho="lg">
      <RegisterForm onSuccess={onSuccess} />
      <p className="mt-5 text-center text-sm text-[var(--portal-text-secondary)]">
        ¿Ya tenés cuenta?{' '}
        <Link
          to={ROUTES.login}
          className="font-medium text-[var(--portal-accent-text)] hover:text-[var(--portal-accent-hover)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] rounded-[var(--radius-tag)]"
        >
          Iniciá sesión
        </Link>
      </p>
    </MarcoAcceso>
  );
}
