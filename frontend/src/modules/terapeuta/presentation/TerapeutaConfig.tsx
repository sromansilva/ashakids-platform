import { useEffect, useRef, useState } from 'react';
import {
  UserRound,
  CalendarDays,
  Bell,
  ShieldCheck,
  Mail,
  GraduationCap,
  Globe,
  Sliders,
  FileText,
  Info,
  ExternalLink,
  Camera,
  Phone,
  CreditCard,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { AvailabilityEditor } from '@/shared/presentation/components/common/AvailabilityEditor';
import { NotificationPreferences } from '@/shared/presentation/components/common/NotificationPreferences';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { useRoleProfile } from '@/shared/application/hooks/useRoleProfile';
import { useAuth } from '@/modules/auth/application/useAuth';
import { useWrite } from '@/shared/application/hooks/useRemoteData';
import { usersService } from '@/modules/clinica/infrastructure/clinicalService';
import { terapeutasService } from '@/modules/public/infrastructure/terapeutasService';
export { TerapeutaIncidencias } from './TerapeutaIncidencias';

export function TerapeutaConfig() {
  const [tab, setTab] = useState('perfil');
  const { user } = useAuth();
  const profile = useRoleProfile();
  const data = profile.error ? undefined : profile.data;
  const account = data?.user;
  const therapist = data && 'perfil_terapeuta' in data ? data.perfil_terapeuta : null;
  const photoInput = useRef<HTMLInputElement>(null);
  const [phone, setPhone] = useState('');
  const [professionalId, setProfessionalId] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [profileValidation, setProfileValidation] = useState('');
  const [profileNotice, setProfileNotice] = useState('');

  useEffect(() => {
    if (!therapist) return;
    setPhone(therapist.telefono ?? '');
    setProfessionalId(therapist.cedula_profesional ?? '');
    setPhotoPreview(null);
  }, [therapist]);

  useEffect(() => () => {
    if (photoPreview?.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const saveProfile = useWrite(
    (changes: { telefono: string; cedula_profesional: string }) => terapeutasService.updateMyProfile(changes),
    () => {
      setProfileNotice('Teléfono y cédula profesional actualizados.');
      setProfileValidation('');
    }
  );
  const uploadPhoto = useWrite(
    (form: FormData) => terapeutasService.uploadMyProfilePhoto(form),
    () => setProfileNotice('Foto de perfil actualizada.')
  );
  const removePhoto = useWrite(
    () => terapeutasService.removeMyProfilePhoto(),
    () => {
      setPhotoPreview(null);
      setProfileNotice('Foto de perfil eliminada.');
    }
  );

  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [validation, setValidation] = useState('');
  const change = useWrite(
    () =>
      usersService.edit(user!.id_usuario, {
        current_password: passwords.current,
        password: passwords.next,
      }),
    () => setPasswords({ current: '', next: '', confirm: '' })
  );

  const tabs = [
    { key: 'perfil', label: 'Perfil', icon: UserRound },
    { key: 'disponibilidad', label: 'Disponibilidad', icon: CalendarDays },
    { key: 'notificaciones', label: 'Notificaciones', icon: Bell },
    { key: 'seguridad', label: 'Seguridad', icon: ShieldCheck },
  ];

  const fullName = account ? `${account.nombres} ${account.apellidos}` : (user?.nombres ? `${user.nombres} ${user.apellidos || ''}` : '');
  const email = account?.email || user?.email || '';
  const specialty = therapist?.especialidad || 'Sin registrar';
  const experience = therapist?.anios_experiencia?.toString() || 'Sin registrar';
  const languages = therapist?.idiomas || 'Sin registrar';
  const bio = therapist?.descripcion_profesional || 'Sin registrar';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'PA';
  const profilePhoto = photoPreview || therapist?.foto_perfil_url || null;
  const profileBusy = saveProfile.isPending || uploadPhoto.isPending || removePhoto.isPending;

  const handlePhotoSelection = (file?: File) => {
    if (!file) return;
    setProfileNotice('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfileValidation('Elige una imagen JPG, PNG o WebP.');
      if (photoInput.current) photoInput.current.value = '';
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setProfileValidation('La foto no puede superar 3 MB.');
      if (photoInput.current) photoInput.current.value = '';
      return;
    }
    setProfileValidation('');
    setPhotoPreview(URL.createObjectURL(file));
    const form = new FormData();
    form.append('foto', file);
    void uploadPhoto.submit(form);
    if (photoInput.current) photoInput.current.value = '';
  };

  return (
    <div className="therapist-page text-ink">
      <PageShell>
        <PageHeader
          title="Configuración"
          description="Gestiona tu disponibilidad, notificaciones y seguridad."
          actions={
            <nav aria-label="Configuración" className="flex flex-wrap items-center gap-2">
              {tabs.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  onClick={() => setTab(key)}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold transition-all ${
                    tab === key
                      ? 'bg-violet-600 text-white asha-press asha-press-violet'
                      : 'border-2 border-line bg-surface-2 text-ink-2 hover:bg-violet-50'
                  }`}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            </nav>
          }
        />

      {/* Main Tab Content */}
      {tab === 'perfil' && (
        <div className="therapist-settings-panel grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] xl:items-start">
          <Crd className="space-y-5 p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink">Información del perfil</h2>

            <RemoteFeedback pending={profile.isPending} error={profile.error} retry={() => void profile.refetch()} />

            {/* Profile Avatar & Name */}
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-violet-100 text-lg font-extrabold text-violet-600">
                {profilePhoto ? <img src={profilePhoto} alt={`Foto de ${fullName}`} className="h-full w-full rounded-full object-cover" /> : initials}
              </div>
              <div>
                <p className="font-display text-base font-bold text-ink">{fullName}</p>
                <p className="mt-0.5 text-xs font-bold text-ink-2">{specialty}</p>
              </div>
            </div>

            {/* 2-Column Fields Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="therapist-profile-0" className="mb-1 block text-xs font-bold text-ink-2">Nombre completo</label>
                <div className="relative">
                  <UserRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                  <input
                    id="therapist-profile-0"
                    aria-label="Nombre completo"
                    readOnly
                    value={fullName}
                    className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 py-2.5 pl-10 pr-4 text-xs font-extrabold text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="therapist-profile-1" className="mb-1 block text-xs font-bold text-ink-2">Correo electrónico</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                  <input
                    id="therapist-profile-1"
                    aria-label="Correo electrónico"
                    readOnly
                    value={email}
                    className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 py-2.5 pl-10 pr-4 text-xs font-extrabold text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="therapist-profile-2" className="mb-1 block text-xs font-bold text-ink-2">Especialidad principal</label>
                <div className="relative">
                  <GraduationCap size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                  <input
                    id="therapist-profile-2"
                    aria-label="Especialidad principal"
                    readOnly
                    value={specialty}
                    className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 py-2.5 pl-10 pr-4 text-xs font-extrabold text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="therapist-profile-3" className="mb-1 block text-xs font-bold text-ink-2">Años de experiencia</label>
                <div className="relative">
                  <Sliders size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                  <input
                    id="therapist-profile-3"
                    aria-label="Años de experiencia"
                    readOnly
                    value={experience}
                    className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 py-2.5 pl-10 pr-4 text-xs font-extrabold text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="therapist-profile-4" className="mb-1 block text-xs font-bold text-ink-2">Idiomas</label>
                <div className="relative">
                  <Globe size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                  <input
                    id="therapist-profile-4"
                    readOnly
                    value={languages}
                    className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 py-2.5 pl-10 pr-4 text-xs font-extrabold text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="therapist-profile-5" className="mb-1 block text-xs font-bold text-ink-2">Sobre mí</label>
                <div className="relative">
                  <FileText size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                  <input
                    id="therapist-profile-5"
                    readOnly
                    value={bio}
                    className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 py-2.5 pl-10 pr-4 text-xs font-extrabold text-ink focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Admin Notice Banner */}
            <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-violet-200 bg-violet-100 p-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <Info size={16} className="shrink-0 text-violet-600" />
                <p className="text-xs font-bold text-violet-800">
                  Los datos institucionales se actualizan con administración. Aquí puedes editar tu teléfono, cédula y foto.
                </p>
              </div>
              <a
                href="mailto:soporte@ashakids.com"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-violet-600 hover:underline"
              >
                Solicitar actualización <ExternalLink size={13} />
              </a>
            </div>
          </Crd>

          <Crd className="p-5 sm:p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-ink">Contacto y foto de perfil</h2>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                setProfileNotice('');
                const cleanPhone = phone.trim();
                const cleanProfessionalId = professionalId.trim();
                if (cleanPhone && !/^[+()\d\s.-]{7,20}$/.test(cleanPhone)) {
                  setProfileValidation('Ingresa un teléfono válido de 7 a 20 caracteres.');
                  return;
                }
                if (cleanProfessionalId && !/^[A-Za-z0-9./ -]{1,40}$/.test(cleanProfessionalId)) {
                  setProfileValidation('La cédula solo puede contener letras, números, espacios, puntos, guiones o barras.');
                  return;
                }
                setProfileValidation('');
                void saveProfile.submit({ telefono: cleanPhone, cedula_profesional: cleanProfessionalId });
              }}
            >
              {/* Photo */}
              <div className="rounded-2xl border-2 border-line bg-surface-2 p-4">
                <p className="mb-2.5 text-xs font-extrabold text-ink">Foto de perfil</p>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-extrabold text-violet-600">
                    {profilePhoto ? <img src={profilePhoto} alt="" className="h-full w-full rounded-full object-cover" /> : initials}
                  </div>
                  <div className="min-w-0">
                    <input
                      ref={photoInput}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      aria-label="Seleccionar foto de perfil"
                      onChange={(event) => handlePhotoSelection(event.currentTarget.files?.[0])}
                    />
                    <button
                      type="button"
                      disabled={profileBusy || !therapist}
                      onClick={() => photoInput.current?.click()}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-line-strong bg-surface px-3 py-1.5 text-xs font-bold text-violet-600 transition-colors hover:bg-violet-50"
                    >
                      <Camera size={13} />
                      {uploadPhoto.isPending ? 'Subiendo…' : 'Cambiar foto'}
                    </button>
                    {therapist?.foto_perfil_url && !photoPreview && (
                      <button
                        type="button"
                        disabled={profileBusy}
                        onClick={() => {
                          setProfileNotice('');
                          void removePhoto.submit(undefined);
                        }}
                        className="ml-2 inline-flex min-h-11 min-w-11 items-center justify-center px-2 cursor-pointer text-xs font-bold text-danger-ink hover:underline disabled:opacity-50"
                      >
                        Quitar foto
                      </button>
                    )}
                    <p className="mt-1 text-xs text-ink-3">JPG, PNG o WebP · máximo 3 MB</p>
                  </div>
                </div>
              </div>

              {/* Phone */}
              <div className="rounded-2xl border-2 border-line bg-surface-2 p-4">
                <label htmlFor="therapist-profile-phone" className="mb-2 block text-xs font-extrabold text-ink">Teléfono</label>
                <div className="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-line bg-surface px-3">
                  <Phone size={14} className="shrink-0 text-ink-4" />
                  <input
                    id="therapist-profile-phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength={20}
                    disabled={profileBusy || !therapist}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Agregar teléfono"
                    className="w-full min-w-0 py-2.5 text-xs font-bold text-ink outline-none placeholder:text-ink-4"
                  />
                </div>
              </div>

              {/* Credential */}
              <div className="rounded-2xl border-2 border-line bg-surface-2 p-4">
                <label htmlFor="therapist-profile-license" className="mb-2 block text-xs font-extrabold text-ink">Cédula profesional</label>
                <div className="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-line bg-surface px-3">
                  <CreditCard size={14} className="shrink-0 text-ink-4" />
                  <input
                    id="therapist-profile-license"
                    type="text"
                    autoComplete="off"
                    maxLength={40}
                    disabled={profileBusy || !therapist}
                    value={professionalId}
                    onChange={(event) => setProfessionalId(event.target.value)}
                    placeholder="Agregar número de cédula"
                    className="w-full min-w-0 py-2.5 text-xs font-bold text-ink outline-none placeholder:text-ink-4"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Btn type="submit" disabled={profileBusy || !therapist}>
                  {saveProfile.isPending ? 'Guardando…' : 'Guardar teléfono y cédula'}
                </Btn>
                <p className="text-xs text-ink-3">Se guarda en tu perfil profesional.</p>
              </div>
              <div className="space-y-2">
                <RemoteFeedback error={saveProfile.error || uploadPhoto.error || removePhoto.error} />
                {profileValidation && <p role="alert" className="text-xs font-bold text-danger-ink">{profileValidation}</p>}
                {profileNotice && <p role="status" className="text-xs font-bold text-ok-ink">✓ {profileNotice}</p>}
              </div>
            </form>
          </Crd>
        </div>
      )}

      {tab !== 'perfil' && (
        <section className="asha-card therapist-settings-panel p-5 sm:p-6">
          {tab === 'disponibilidad' && <AvailabilityEditor />}
          {tab === 'notificaciones' && <NotificationPreferences />}
          {tab === 'seguridad' && (
            <form
              className="max-w-lg space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                setValidation('');
                if (!passwords.current) {
                  setValidation('Ingresa tu contraseña actual.');
                  return;
                }
                if (passwords.next.length < 12 || passwords.next.length > 128) {
                  setValidation('La contraseña debe tener entre 12 y 128 caracteres.');
                  return;
                }
                if (passwords.next !== passwords.confirm) {
                  setValidation('Las contraseñas no coinciden.');
                  return;
                }
                if (user) void change.submit(undefined);
              }}
            >
              <h2 className="font-display text-lg font-bold text-ink">Seguridad de la cuenta</h2>
              {(['current', 'next', 'confirm'] as const).map((key, index) => (
                <div key={key}>
                  <label htmlFor={`password-${key}`} className="mb-1.5 block text-xs font-bold text-ink-2">
                    {['Contraseña actual', 'Nueva contraseña', 'Confirmar contraseña'][index]}
                  </label>
                  <div className="relative">
                    <input
                      id={`password-${key}`}
                      type={visible[key] ? 'text' : 'password'}
                      autoComplete={key === 'current' ? 'current-password' : 'new-password'}
                      value={passwords[key]}
                      onChange={(event) => {
                        setPasswords((p) => ({ ...p, [key]: event.target.value }));
                        setValidation('');
                      }}
                      disabled={change.isPending}
                      maxLength={128}
                      className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 p-3 pr-12 text-xs font-bold text-ink focus:border-violet-500 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-violet-100"
                    />
                    <button
                      type="button"
                      aria-label={`${visible[key] ? 'Ocultar' : 'Mostrar'} ${
                        ['contraseña actual', 'nueva contraseña', 'confirmación de contraseña'][index]
                      }`}
                      onClick={() => setVisible((v) => ({ ...v, [key]: !v[key] }))}
                      className="absolute right-2 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-ink-4 hover:text-ink"
                    >
                      {visible[key] ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              ))}
              {validation && <p role="alert" className="text-xs font-bold text-danger-ink">{validation}</p>}
              <RemoteFeedback error={change.error} />
              {change.isSuccess && !Object.values(passwords).some(Boolean) && (
                <p role="status" className="text-xs font-bold text-ok-ink">
                  ✓ Contraseña actualizada correctamente.
                </p>
              )}
              <Btn type="submit" disabled={change.isPending || !user}>
                {change.isPending ? 'Guardando…' : 'Cambiar contraseña'}
              </Btn>
            </form>
          )}
        </section>
      )}
      </PageShell>
    </div>
  );
}
