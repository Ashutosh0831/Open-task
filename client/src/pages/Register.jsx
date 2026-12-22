import { Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import { useAuth } from '../context/AuthContext';

const fields = [
  { name: 'name', label: 'Name', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  {
    name: 'password',
    label: 'Password (at least 8 characters)',
    type: 'password',
    autoComplete: 'new-password',
  },
];

export default function Register() {
  const { register } = useAuth();
  return (
    <AuthForm
      title="Create an account"
      submitLabel="Create account"
      fields={fields}
      onSubmit={register}
      footer={
        <>
          Already registered? <Link to="/login">Log in</Link>
        </>
      }
    />
  );
}
