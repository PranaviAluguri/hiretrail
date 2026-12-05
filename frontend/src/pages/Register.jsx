import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';

const RULES = [
  [(p) => p.length >= 8, '8+ characters'],
  [(p) => /[a-z]/.test(p), 'lowercase letter'],
  [(p) => /[A-Z]/.test(p), 'uppercase letter'],
  [(p) => /\d/.test(p), 'number'],
  [(p) => /[^A-Za-z0-9]/.test(p), 'symbol'],
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const missing = RULES.filter(([test]) => !test(password)).map(([, label]) => label);
  const strong = password.length > 0 && missing.length === 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!strong) return toast.error('Please choose a stronger password');
    setBusy(true);
    try {
      const { data } = await register(name, email, password);
      toast.success(data.message || 'Account created!', { duration: 6000 });
      navigate('/login');
    } catch (err) {
      toast.error(errMsg(err, 'Could not reach the server. Try again in a moment.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h1 className="logo">HireTrail</h1>
        <p className="muted center">Create your free account</p>
        <label>Full Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Pranavi Aluguri" required />
        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        <label>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 chars, uppercase, number, special" required />
        {password && (
          <p className={`strength ${strong ? 'ok' : 'bad'}`}>
            {strong ? 'Strong password ✓' : `Needs: ${missing.join(', ')}`}
          </p>
        )}
        <button className="btn full" disabled={busy}>{busy ? 'Creating...' : 'Create Account'}</button>
        <p className="muted center small">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
