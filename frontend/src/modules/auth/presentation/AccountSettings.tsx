import { useCallback, useEffect, useRef, useState } from 'react';
import { authService } from '@/modules/auth/infrastructure/authService';
import { useAuth } from '@/modules/auth/application/useAuth';
import type { TwoFactorSetupData } from '@/modules/auth/domain/auth';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Inp } from '@/shared/presentation/components/common/Inp';

export function AccountSettings() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState<boolean | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState('');
  const [setup, setSetup] = useState<TwoFactorSetupData | null>(null);
  const [code, setCode] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [currentCode, setCurrentCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [securityNotice, setSecurityNotice] = useState('');

  const mountedRef = useRef(true);

  const loadTwoFactorStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError('');
    try {
      const status = await authService.get2faStatus();
      if (mountedRef.current) setTwoFactorEnabled(status.totp_activado);
    } catch (error: unknown) {
      if (mountedRef.current) {
        setStatusError(error instanceof Error ? error.message : 'No se pudo consultar el segundo factor.');
      }
    } finally {
      if (mountedRef.current) setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void loadTwoFactorStatus();
    return () => { mountedRef.current = false; };
  }, [loadTwoFactorStatus]);

  async function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError('');
    setPasswordNotice('');
    if (!currentPassword) return setPasswordError('Ingresa tu contraseña actual.');
    if (newPassword.length < 12 || newPassword.length > 128) return setPasswordError('La nueva contraseña debe tener entre 12 y 128 caracteres.');
    if (newPassword !== confirmPassword) return setPasswordError('Las contraseñas nuevas no coinciden.');
    setPasswordBusy(true);
    try {
      const result = await authService.changePassword(currentPassword, newPassword);
      setPasswordNotice(result.message || 'Contraseña actualizada.');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'No se pudo cambiar la contraseña.');
    } finally { setPasswordBusy(false); }
  }

  async function startTwoFactor() {
    setBusy(true); setSecurityError(''); setSecurityNotice('');
    try { setSetup(await authService.setup2fa({ password: setupPassword, current_code: currentCode || undefined })); }
    catch (error) { setSecurityError(error instanceof Error ? error.message : 'No se pudo iniciar la configuración 2FA.'); }
    finally { setBusy(false); }
  }

  async function confirmTwoFactor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setSecurityError('');
    try {
      await authService.confirm2faSetup(code);
      setTwoFactorEnabled(true); setSetup(null); setCode(''); setSetupPassword(''); setCurrentCode('');
      setSecurityNotice('Autenticación en dos pasos activada.');
    } catch (error) { setSecurityError(error instanceof Error ? error.message : 'El código no es válido.'); }
    finally { setBusy(false); }
  }

  async function disableTwoFactor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setSecurityError(''); setSecurityNotice('');
    if (!disablePassword) { setBusy(false); return setSecurityError('Confirma con tu contraseña.'); }
    try {
      await authService.disable2fa({ password: disablePassword });
      setTwoFactorEnabled(false); setDisablePassword('');
      setSecurityNotice('Autenticación en dos pasos desactivada.');
    } catch (error) { setSecurityError(error instanceof Error ? error.message : 'No se pudo desactivar 2FA.'); }
    finally { setBusy(false); }
  }

  const fullName = [user?.nombres, user?.apellidos].filter(Boolean).join(' ');
  return <div className="grid gap-6 xl:grid-cols-2">
    <section className="asha-card rounded-3xl p-5 sm:p-7" aria-labelledby="account-profile-title">
      <h2 id="account-profile-title" className="font-display text-xl font-semibold text-ink">Mi perfil</h2>
      <p className="mt-1 text-sm text-ink-2">Información de la cuenta autenticada.</p>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        {[['Nombre', fullName], ['Correo', user?.email], ['Usuario', user?.codigo_usuario], ['Rol', user?.rol], ['Estado', user?.activo ? 'Activo' : 'Inactivo']].map(([label, value]) => <div key={label}>
          <dt className="mb-1 text-xs font-bold text-ink-2">{label}</dt>
          <dd className="break-words rounded-2xl border border-line bg-surface-2 px-3 py-2.5 text-sm font-bold text-ink">{value || '—'}</dd>
        </div>)}
      </dl>
      <p className="mt-4 text-xs text-ink-2">{user?.rol === 'ADMIN'
        ? 'Para corregir tu nombre o correo, contacta al titular del sistema o a otro administrador autorizado. Estos datos identifican tu cuenta en los registros.'
        : 'Para corregir tu nombre o correo, solicita el cambio a Administración. Estos datos identifican tu cuenta en los registros del sistema.'}</p>
    </section>

    <section className="asha-card space-y-6 rounded-3xl p-5 sm:p-7" aria-labelledby="account-security-title">
      <div><h2 id="account-security-title" className="font-display text-xl font-semibold text-ink">Seguridad</h2><p className="mt-1 text-sm text-ink-2">Actualiza tu contraseña y protege el acceso con un segundo factor.</p></div>
      <form className="space-y-3" onSubmit={submitPassword}>
        <h3 className="font-display font-semibold text-ink">Cambiar contraseña</h3>
        <Inp label="Contraseña actual" type="password" value={currentPassword} onChange={setCurrentPassword} />
        <Inp label="Nueva contraseña" type="password" minLength={12} maxLength={128} value={newPassword} onChange={setNewPassword} />
        <Inp label="Confirmar contraseña" type="password" minLength={12} maxLength={128} value={confirmPassword} onChange={setConfirmPassword} />
        <p className="text-xs text-ink-2">Al guardarla se cerrarán las demás sesiones activas.</p>
        {passwordError && <p role="alert" className="text-sm font-bold text-danger-ink">{passwordError}</p>}
        {passwordNotice && <p role="status" className="text-sm font-bold text-ok-ink">{passwordNotice}</p>}
        <Btn variant="primary" type="submit" disabled={passwordBusy}>{passwordBusy ? 'Guardando…' : 'Actualizar contraseña'}</Btn>
      </form>

      <div className="border-t border-line pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display font-semibold text-ink">Autenticación en dos pasos</h3><p className="text-xs text-ink-2">Estado: {statusLoading ? 'consultando…' : twoFactorEnabled === null ? 'no disponible' : twoFactorEnabled ? 'activada' : 'desactivada'}</p></div>
        </div>
        {statusError && <div className="mt-3 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm font-bold text-danger-ink">{statusError}</p>
          <Btn variant="outline" type="button" disabled={statusLoading} onClick={() => void loadTwoFactorStatus()}>{statusLoading ? 'Consultando…' : 'Reintentar'}</Btn>
        </div>}
        {twoFactorEnabled !== null && !setup && <div className="mt-4 space-y-3">
          <Inp label="Contraseña para confirmar el 2FA" type="password" value={setupPassword} onChange={setSetupPassword} />
          {twoFactorEnabled && <Inp label="Código 2FA actual" maxLength={6} value={currentCode} onChange={(v) => setCurrentCode(v.replace(/\D/g, ''))} />}
          <Btn variant="primary" type="button" disabled={busy || (twoFactorEnabled === true && currentCode.length !== 6)} onClick={() => void startTwoFactor()}>{busy ? 'Preparando…' : twoFactorEnabled ? 'Reemplazar 2FA' : 'Activar 2FA'}</Btn>
        </div>}
        {setup && <form onSubmit={confirmTwoFactor} className="mt-4 space-y-3">
          <p className="text-sm text-ink-2">Escanea este QR con tu aplicación autenticadora. Guarda el secreto de recuperación en un lugar seguro.</p>
          <img src={setup.qr_code} alt="Código QR para configurar autenticación en dos pasos" className="mx-auto h-48 w-48 rounded-2xl border border-line p-2" />
          <p className="break-all rounded-2xl bg-surface-2 p-3 text-center font-mono text-sm text-ink">{setup.manual_code}</p>
          <Inp label="Código de 6 dígitos" maxLength={6} value={code} onChange={(v) => setCode(v.replace(/\D/g, ''))} />
          <div className="flex flex-wrap gap-3"><Btn variant="primary" type="submit" disabled={busy || code.length !== 6}>Confirmar y activar</Btn><Btn variant="outline" type="button" disabled={busy} onClick={() => { setSetup(null); setCode(''); }}>Cancelar</Btn></div>
        </form>}
        {twoFactorEnabled && <form onSubmit={disableTwoFactor} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1"><Inp label="Confirma con tu contraseña" type="password" value={disablePassword} onChange={setDisablePassword} /></div>
          <Btn variant="danger" type="submit" disabled={busy}>Desactivar 2FA</Btn>
        </form>}
        {securityError && <p role="alert" className="mt-3 text-sm font-bold text-danger-ink">{securityError}</p>}
        {securityNotice && <p role="status" className="mt-3 text-sm font-bold text-ok-ink">{securityNotice}</p>}
      </div>
    </section>
  </div>;
}
