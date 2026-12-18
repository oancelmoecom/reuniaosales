import { useState, type FormEvent } from 'react';
import { ArrowRight, Lock, Mail, ShieldCheck, User, Building2 } from 'lucide-react';
import { authenticateLocalUser, loadUsers, registerLocalUser } from '../utils/authUtils';
import type { UserProfile } from '../types';
import { LogoRS } from './LogoRS';

interface AuthScreenProps {
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const existingUsersCount = loadUsers().length;
  const [mode, setMode] = useState<'login' | 'register'>(
    existingUsersCount > 0 ? 'login' : 'register'
  );
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await registerLocalUser({ name, email, password, businessName });
        if (res.error || !res.user) {
          setError(res.error || 'Não foi possível criar a conta.');
        } else {
          onAuthenticated(res.user);
        }
      } else {
        const res = await authenticateLocalUser(email, password);
        if (res.error || !res.user) {
          setError(res.error || 'Não foi possível entrar.');
        } else {
          onAuthenticated(res.user);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[#050507] text-white lg:flex-row">
      {/* Ambient glowing circles */}
      <div className="pointer-events-none fixed -top-32 -left-24 h-96 w-96 rounded-full bg-[#C8A45D]/14 blur-[110px]" />
      <div className="pointer-events-none fixed -bottom-32 right-0 h-96 w-96 rounded-full bg-[#22E574]/10 blur-[120px]" />

      {/* Left Brand Panel */}
      <div className="relative z-10 flex flex-col justify-between border-b border-white/8 bg-[#08080b]/75 px-8 py-10 backdrop-blur-xl lg:w-[46%] lg:border-r lg:border-b-0 lg:px-14 lg:py-14">
        <div className="flex items-center gap-3.5">
          <LogoRS size="lg" />
          <div>
            <span className="block font-gothic text-3xl font-bold tracking-wide text-white">
              Reunião de Sales
            </span>
            <span className="block text-[11px] font-medium tracking-[0.16em] text-[#E2BD6B]">
              GESTÃO COMERCIAL
            </span>
          </div>
        </div>

        <div className="my-12 max-w-md lg:my-0">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white lg:text-4xl">
            Controle suas reuniões, aprovações e{' '}
            <span className="bg-gradient-to-r from-[#FFF0BF] via-[#D7B261] to-[#22E574] bg-clip-text text-transparent">
              lucro em tempo real
            </span>
            .
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#A1A1AA]">
            Agende reuniões rapidamente, aprove ou cancele vendas com um toque e acompanhe
            exatamente o quanto você vai receber.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="card-tech p-4">
              <p className="text-sm font-semibold text-[#F4D88D]">Rápido e direto</p>
              <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                Cadastre reuniões apenas com o horário de início e gerencie tudo em segundos.
              </p>
            </div>
            <div className="card-tech p-4">
              <p className="text-sm font-semibold text-[#2FF383]">Aprovação em 1 clique</p>
              <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                Aprove vendas fechadas ou cancele reuniões diretamente no painel.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#8E8E99]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#E2BD6B]" />
          <span>Dados privados salvos localmente neste navegador · Fuso America/Sao_Paulo</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-12 lg:px-14">
        <div className="card-tech w-full max-w-md p-7 sm:p-8">
          <div className="mb-7 flex items-center gap-1 rounded-full border border-white/10 bg-[#070709] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap ${
                mode === 'login'
                  ? 'btn-glow-gold'
                  : 'text-[#8E8E99] hover:text-white'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap ${
                mode === 'register'
                  ? 'btn-glow-gold'
                  : 'text-[#8E8E99] hover:text-white'
              }`}
            >
              Criar conta
            </button>
          </div>

          <h2 className="text-2xl font-bold text-white">
            {mode === 'register' ? 'Crie seu acesso' : 'Bem-vindo de volta'}
          </h2>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            {mode === 'register'
              ? 'Comece com o painel zerado e pronto para seus alunos.'
              : 'Informe seu e-mail e senha para entrar.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                    Nome completo
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E99]" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome"
                      className="input-tech w-full py-2.5 pl-11 pr-4 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-biz" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                    Empresa ou operação (opcional)
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E99]" />
                    <input
                      id="auth-biz"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Ex: Reunião de Sales"
                      className="input-tech w-full py-2.5 pl-11 pr-4 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E99]" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@empresa.com"
                  className="input-tech w-full py-2.5 pl-11 pr-4 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E99]" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 4 caracteres"
                  className="input-tech w-full py-2.5 pl-11 pr-4 text-sm"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-[#FF4D5E]/40 bg-[#FF4D5E]/12 px-4 py-2.5 text-xs text-[#FFB3BA]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-glow-gold mt-2 flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-bold disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Processando...'
                  : mode === 'register'
                  ? 'Criar conta e acessar'
                  : 'Entrar no painel'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
