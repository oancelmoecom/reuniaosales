import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Calendar,
  Download,
  Lock,
  ShieldAlert,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type { AppDataState, AuditLogEntry, UserProfile } from '../types';
import { changeLocalUserPassword, updateLocalUserProfile } from '../utils/authUtils';
import { formatBRL } from '../utils/financeUtils';
import { downloadICS, generateICS, parseICS, type ParsedICSEvent } from '../utils/icsUtils';

interface SettingsViewProps {
  user: UserProfile;
  data: AppDataState;
  onUserUpdated: (user: UserProfile) => void;
  onImportICS: (events: ParsedICSEvent[]) => { added: number; skipped: number };
  onRestoreBackup: (backup: AppDataState) => void;
  onRequestClearAllData: () => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function SettingsView({
  user,
  data,
  onUserUpdated,
  onImportICS,
  onRestoreBackup,
  onRequestClearAllData,
  onNotify,
}: SettingsViewProps) {
  const [name, setName] = useState(user.name);
  const [businessName, setBusinessName] = useState(user.businessName || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const icsInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onNotify('Informe seu nome.', 'error');
      return;
    }
    const updated = updateLocalUserProfile(user.id, { name, businessName });
    if (updated) {
      onUserUpdated(updated);
      onNotify('Nome atualizado com sucesso!', 'success');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError('Confirme sua senha atual primeiro.');
      return;
    }
    if (newPassword.length < 4) {
      setPasswordError('A nova senha precisa ter pelo menos 4 caracteres.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('A confirmação da nova senha não coincide.');
      return;
    }

    const res = await changeLocalUserPassword(user.id, currentPassword, newPassword);
    if (!res.ok) {
      setPasswordError(res.error || 'Senha atual incorreta.');
      onNotify(res.error || 'Erro ao alterar senha.', 'error');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    onNotify('Senha alterada com sucesso!', 'success');
  };

  const handleExportAllICS = () => {
    const active = data.meetings.filter((m) => m.status !== 'cancelada');
    if (active.length === 0) {
      onNotify('Nenhuma reunião ativa para exportar.', 'info');
      return;
    }
    downloadICS('reuniao-de-sales-agenda.ics', generateICS(active));
    onNotify(`${active.length} reunião(ões) exportada(s) em arquivo .ICS.`, 'success');
  };

  const handleImportICSFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const events = parseICS(text);
      if (events.length === 0) {
        onNotify('Nenhum evento válido encontrado neste arquivo .ICS.', 'error');
        return;
      }
      const { added, skipped } = onImportICS(events);
      onNotify(
        `Sincronização .ICS concluída: ${added} adicionado(s)${skipped > 0 ? `, ${skipped} duplicado(s) ignorado(s)` : ''}.`,
        'success'
      );
    } catch {
      onNotify('Falha ao importar arquivo .ICS.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reuniao-de-sales-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Backup completo exportado em JSON.', 'success');
  };

  const handleRestoreFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<AppDataState>;
      if (!Array.isArray(parsed.meetings) || !Array.isArray(parsed.transactions)) {
        onNotify('Arquivo de backup inválido.', 'error');
        return;
      }
      onRestoreBackup({
        clients: Array.isArray(parsed.clients) ? parsed.clients : [],
        offerings: Array.isArray(parsed.offerings) ? parsed.offerings : [],
        meetings: parsed.meetings,
        transactions: parsed.transactions,
        auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
        settings: parsed.settings || data.settings,
      });
      onNotify('Backup restaurado com sucesso.', 'success');
    } catch {
      onNotify('Não foi possível ler o arquivo JSON.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs font-semibold tracking-[0.14em] text-[#F0CF7E]">
          Preferências &amp; Segurança
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
          Configurações
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile */}
        <section className="card-tech p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8A45D]/18 text-[#F4D88D] shadow-[0_0_16px_rgba(200,164,93,0.28)]">
              <User className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">Alterar nome</h2>
              <p className="text-xs text-[#8E8E99]">{user.email}</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label htmlFor="set-name" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Nome completo
              </label>
              <input
                id="set-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-biz" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Empresa / Operação
              </label>
              <input
                id="set-biz"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>
            <button type="submit" className="btn-glow-gold px-6 py-2.5 text-xs font-bold">
              Salvar nome
            </button>
          </form>
        </section>

        {/* Password with strict current password + confirm new password */}
        <section className="card-tech p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8A45D]/18 text-[#F4D88D] shadow-[0_0_16px_rgba(200,164,93,0.28)]">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">Alterar senha</h2>
              <p className="text-xs text-[#8E8E99]">
                Confirme sua senha atual para definir uma nova senha.
              </p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="set-cur-pass" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Senha atual *
              </label>
              <input
                id="set-cur-pass"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Digite sua senha atual"
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-new-pass" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Nova senha (mín. 4 caracteres) *
              </label>
              <input
                id="set-new-pass"
                type="password"
                required
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Digite a nova senha"
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="set-confirm-pass" className="mb-1.5 block text-xs font-medium text-[#E4E4E7]">
                Confirmar nova senha *
              </label>
              <input
                id="set-confirm-pass"
                type="password"
                required
                minLength={4}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Repita a nova senha"
                className="input-tech w-full px-4 py-2.5 text-sm"
              />
            </div>

            {passwordError && (
              <p
                role="alert"
                className="rounded-2xl border border-[#FF4D5E]/40 bg-[#FF4D5E]/12 px-4 py-2.5 text-xs text-[#FFB3BA]"
              >
                {passwordError}
              </p>
            )}

            <button type="submit" className="btn-glow-gold px-6 py-2.5 text-xs font-bold">
              Atualizar senha
            </button>
          </form>
        </section>

        {/* Calendar Sync via .ICS */}
        <section className="card-tech p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#22E574]/14 text-[#2FF383]">
              <Calendar className="h-5 w-5" />
            </span>
            <h2 className="text-base font-bold text-white">Agenda (.ICS)</h2>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-[#A1A1AA]">
            Exporte ou importe arquivos universais <strong className="text-white">.ICS</strong> compatíveis
            com Google Calendar, Apple Calendar, Android e Outlook.
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <input
              ref={icsInputRef}
              type="file"
              accept=".ics,text/calendar"
              onChange={handleImportICSFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleExportAllICS}
              className="btn-glow-gold flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar .ICS</span>
            </button>
            <button
              type="button"
              onClick={() => icsInputRef.current?.click()}
              className="btn-glow-glass flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Importar .ICS</span>
            </button>
          </div>
        </section>

        {/* Backup & Data */}
        <section className="card-tech p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C8A45D]/14 text-[#F4D88D]">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <h2 className="text-base font-bold text-white">Backup Local</h2>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-[#A1A1AA]">
            Todos os registros são salvos automaticamente neste navegador. Baixe um backup em JSON
            sempre que quiser.
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="btn-glow-glass flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Baixar JSON</span>
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="btn-glow-glass flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Restaurar JSON</span>
            </button>
            <button
              type="button"
              onClick={onRequestClearAllData}
              className="btn-glow-red flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Zerar dados</span>
            </button>
          </div>
        </section>
      </div>

      {/* Audit Log */}
      <section className="card-tech overflow-hidden">
        <div className="border-b border-white/10 bg-white/[0.02] px-6 py-4">
          <h2 className="text-base font-bold text-white">Histórico de alterações</h2>
        </div>

        {data.auditLog.length === 0 ? (
          <p className="px-6 py-8 text-center text-xs text-[#8E8E99]">
            Nenhuma alteração registrada ainda.
          </p>
        ) : (
          <div className="max-h-[320px] divide-y divide-white/8 overflow-y-auto">
            {data.auditLog.slice(0, 60).map((entry: AuditLogEntry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 text-xs">
                <div>
                  <p className="font-medium text-white">{entry.description}</p>
                  <p className="mt-0.5 text-[11px] text-[#8E8E99]">
                    {entry.action} ·{' '}
                    {new Intl.DateTimeFormat('pt-BR', {
                      timeZone: 'America/Sao_Paulo',
                      dateStyle: 'short',
                      timeStyle: 'short',
                    }).format(new Date(entry.timestamp))}
                  </p>
                </div>
                {(entry.previousValue !== undefined || entry.newValue !== undefined) && (
                  <p className="font-mono text-[11px] tabular-nums text-[#A1A1AA]">
                    {entry.previousValue !== undefined ? formatBRL(entry.previousValue) : '—'}
                    {' → '}
                    <span className="text-[#F4D88D]">
                      {entry.newValue !== undefined ? formatBRL(entry.newValue) : '—'}
                    </span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
