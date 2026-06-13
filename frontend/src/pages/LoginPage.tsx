import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { Spinner } from '../components/Spinner';
import { UserRole } from '../types';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('agent');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, password, role });
      toast.success(`Welcome${user.name ? `, ${user.name}` : ''}!`);
      navigate('/');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Brand panel */}
      <div className="relative hidden flex-1 flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 p-12 text-white lg:flex">
        <Logo />
        <div className="max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight">
            Real-time video support, built for your team.
          </h1>
          <p className="mt-4 text-brand-100">
            Launch secure video rooms, chat, share files, and record sessions — all routed
            through your own Mediasoup SFU. No third-party video APIs.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-brand-50">
            <li>• HD video & audio via WebRTC SFU</li>
            <li>• Live chat, typing indicators & file sharing</li>
            <li>• Server-side call recording & analytics</li>
          </ul>
        </div>
        <p className="text-xs text-brand-200">© {new Date().getFullYear()} SupportVision</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Logo />
            <ThemeToggle />
          </div>
          <div className="card">
            <div className="mb-6 hidden justify-end lg:flex">
              <ThemeToggle />
            </div>
            <h2 className="text-2xl font-bold">
              {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Enter your credentials to continue.'
                : 'Register as an agent or customer.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="label" htmlFor="name">
                    Full name
                  </label>
                  <input
                    id="name"
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Jane Doe"
                  />
                </div>
              )}
              <div>
                <label className="label" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@company.com"
                />
              </div>
              <div>
                <label className="label" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                />
              </div>
              {mode === 'register' && (
                <div>
                  <label className="label">I am a…</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['agent', 'customer'] as UserRole[]).map((r) => (
                      <button
                        type="button"
                        key={r}
                        onClick={() => setRole(r)}
                        className={`rounded-lg border px-4 py-2 text-sm font-medium capitalize transition ${
                          role === r
                            ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading && <Spinner size={16} />}
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                className="font-semibold text-brand-600 hover:underline"
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              >
                {mode === 'login' ? 'Register' : 'Sign in'}
              </button>
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-slate-400">
            Demo accounts (after running <code>npm run seed</code>): agent@supportvision.dev /
            customer@supportvision.dev / admin@supportvision.dev — password <code>Password123</code>
          </p>
        </div>
      </div>
    </div>
  );
}
