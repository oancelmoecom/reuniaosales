import {
  BarChart3,
  Calendar,
  FileBarChart2,
  GraduationCap,
  Handshake,
  LogOut,
  Menu,
  Plus,
  Settings,
  Wallet,
  X,
  TrendingUp,
} from 'lucide-react';
import type { NavPage, UserProfile } from '../types';
import { LogoRS } from './LogoRS';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  user: UserProfile;
  onLogout: () => void;
  onQuickNewMeeting: () => void;
  mobileOpen: boolean;
  onToggleMobile: (open: boolean) => void;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: typeof BarChart3 }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'agenda', label: 'Agenda', icon: Calendar },
  { id: 'reunioes', label: 'Reuniões', icon: Handshake },
  { id: 'clientes', label: 'Alunos cadastrados', icon: GraduationCap },
  { id: 'vendas', label: 'Vendas', icon: TrendingUp },
  { id: 'financeiro', label: 'Financeiro', icon: Wallet },
  { id: 'relatorios', label: 'Relatórios', icon: FileBarChart2 },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  user,
  onLogout,
  onQuickNewMeeting,
  mobileOpen,
  onToggleMobile,
}: SidebarProps) {
  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onToggleMobile(false);
  };

  const navContent = (
    <div className="flex h-full flex-col border-r border-white/8 bg-[#08080b]/92 backdrop-blur-xl">
      {/* Brand */}
      <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/8 px-5">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left group"
        >
          <LogoRS size="md" className="transition-transform duration-200 group-hover:scale-105" />
          <div className="leading-tight">
            <span className="block font-gothic text-[20px] font-bold tracking-wide text-white whitespace-nowrap">
              Reunião de Sales
            </span>
            <span className="block text-[10px] font-medium tracking-[0.14em] text-[#E2BD6B]">
              PAINEL COMERCIAL
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onToggleMobile(false)}
          aria-label="Fechar menu"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] hover:text-white lg:hidden"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Primary Quick Action */}
      <div className="px-4 pt-5 pb-2">
        <button
          type="button"
          onClick={() => {
            onToggleMobile(false);
            onQuickNewMeeting();
          }}
          className="btn-glow-gold flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Nova reunião</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#C8A45D]/22 to-[#C8A45D]/5 text-[#F4D88D] ring-1 ring-[#E2BD6B]/40 shadow-[0_0_20px_rgba(200,164,93,0.2)]'
                  : 'text-[#A1A1AA] hover:bg-white/6 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive ? 'text-[#F4D88D]' : 'text-[#71717A] group-hover:text-[#F4D88D]'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="shrink-0 border-t border-white/8 p-4">
        <div className="flex items-center justify-between gap-2 rounded-full border border-white/8 bg-white/[0.03] px-3.5 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-[11px] text-[#8E8E99]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sair da conta"
            title="Sair"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#A1A1AA] transition-all hover:border-[#FF4D5E]/60 hover:bg-[#FF4D5E]/15 hover:text-[#FF7885] hover:shadow-[0_0_14px_rgba(255,77,94,0.3)]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[258px]">
        {navContent}
      </aside>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/8 bg-[#08080b]/90 px-4 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => onToggleMobile(true)}
          aria-label="Abrir menu de navegação"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#E4E4E7] hover:border-[#E2BD6B]/50"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <LogoRS size="sm" />
          <span className="font-gothic text-lg font-bold tracking-wide text-white whitespace-nowrap">
            Reunião de Sales
          </span>
        </div>

        <button
          type="button"
          onClick={onQuickNewMeeting}
          aria-label="Nova reunião"
          className="btn-glow-gold flex h-10 w-10 items-center justify-center"
        >
          <Plus className="h-4.5 w-4.5" />
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => onToggleMobile(false)}
          />
          <div className="fixed inset-y-0 left-0 w-[274px] max-w-[85vw]">
            {navContent}
          </div>
        </div>
      )}

      {/* Mobile Compact Floating Bottom Pill Bar */}
      <nav
        className="fixed inset-x-3 bottom-3 z-30 grid h-14 grid-cols-5 items-center rounded-full border border-white/12 bg-[#0c0c10]/92 px-2 shadow-[0_12px_36px_rgba(0,0,0,0.8),0_0_24px_rgba(200,164,93,0.12)] backdrop-blur-xl lg:hidden"
        aria-label="Acesso rápido móvel"
      >
        {(
          [
            { id: 'dashboard', label: 'Painel', icon: BarChart3 },
            { id: 'agenda', label: 'Agenda', icon: Calendar },
            { id: 'vendas', label: 'Vendas', icon: TrendingUp },
            { id: 'financeiro', label: 'Caixa', icon: Wallet },
            { id: 'relatorios', label: 'Relatórios', icon: FileBarChart2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`flex h-10 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-all ${
                isActive
                  ? 'bg-[#C8A45D]/18 text-[#F4D88D] shadow-[0_0_12px_rgba(200,164,93,0.22)]'
                  : 'text-[#8E8E99]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
