import { useState } from "react";
import { usePadreConfig } from "./usePadreConfig";
import { useAuth } from "@/modules/auth/application/useAuth";
import { useRoleProfile } from "@/shared/application/hooks/useRoleProfile";
import { PadreConfigHijos } from "./PadreConfigHijos";
import { PadreConfigShowAddChildModal } from "./PadreConfigShowAddChildModal";
import { PadreConfigEditChild } from "./PadreConfigEditChild";
import { PadreConfigDeleteChild } from "./PadreConfigDeleteChild";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { PadreConfigSeguridad } from "./PadreConfigSeguridad";
import { PadreConfigShow2FA } from "./PadreConfigShow2FA";
import { PadreConfigShowDeleteAccount } from "./PadreConfigShowDeleteAccount";
import { FamilyConsentManager } from "@/shared/presentation/components/common/FamilyConsentManager";
import { NotificationPreferences } from "@/shared/presentation/components/common/NotificationPreferences";
import { User, Mail, Contact, Info } from "lucide-react";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";

export function PadreConfig(props: Parameters<typeof usePadreConfig>[0]) {
  const state = usePadreConfig(props);
  const [twoFactorRefreshKey, setTwoFactorRefreshKey] = useState(0);
  const profile = useRoleProfile();
  const { tab, setTab, toast, childList, setShowAddChildModal, setEditChild, setDeleteChild, editChild, deleteChild } = state;

  const { user: authUser } = useAuth();
  const userData = profile.data?.user || authUser;
  const fullName = userData ? `${userData.nombres} ${userData.apellidos || ''}`.trim() : (profile.isPending ? 'Cargando...' : '');
  const email = userData?.email || '';
  const codigo = userData?.codigo_usuario || '';
  const initials = fullName && fullName !== 'Cargando...'
    ? fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map(w => w[0].toUpperCase())
        .join('')
    : (authUser ? `${authUser.nombres?.[0] || ''}${authUser.apellidos?.[0] || ''}`.toUpperCase() : '..');

  return (
    <PageShell>
      <PageHeader
        title="Configuración"
        description="Consulta tu cuenta y gestiona los perfiles de tus hijos."
      />

      {toast && (
        <p role="status" className="bg-ok-soft text-ok-ink border-2 border-ok/30 rounded-2xl p-4 font-bold text-sm">
          {toast}
        </p>
      )}

      {/* Tabs */}
      <nav aria-label="Secciones de configuración" className="flex flex-wrap gap-2.5">
        {state.tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              aria-pressed={active}
              className={`min-h-11 px-5 py-2.5 rounded-2xl font-extrabold text-sm transition-colors duration-150 cursor-pointer ${
                active
                  ? "bg-violet-600 text-white asha-press asha-press-violet"
                  : "bg-surface border-2 border-line-strong text-ink-2 hover:bg-violet-50 hover:text-violet-700 asha-press asha-press-light"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Tab Panels */}
      {tab === "cuenta" && (
        <Crd className="p-6 sm:p-8">
          <RemoteFeedback pending={profile.isPending} error={profile.error} retry={() => void profile.refetch()} />
          
          {/* Card Top: Initials avatar + Title */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center font-display font-semibold text-2xl shrink-0">
              {initials}
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">Datos de la cuenta</h2>
              <p className="text-sm text-ink-3 font-medium mt-0.5">
                Esta es la información de tu cuenta en AshaKids.
              </p>
            </div>
          </div>

          {/* Card Middle: Fields on left, Ashi illustration on right */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center mb-8">
            <div className="space-y-4">
              {/* Field 1: Nombre */}
              <div className="flex items-center gap-4 p-2 rounded-2xl transition-colors">
                <div className="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600 shrink-0">
                  <User size={22} />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink-3">Nombre</p>
                  <p className="text-base font-extrabold text-ink">{fullName}</p>
                </div>
              </div>

              {/* Field 2: Correo */}
              <div className="flex items-center gap-4 p-2 rounded-2xl transition-colors">
                <div className="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600 shrink-0">
                  <Mail size={22} />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink-3">Correo</p>
                  <p className="text-base font-extrabold text-ink break-all">{email}</p>
                </div>
              </div>

              {/* Field 3: Código de usuario */}
              <div className="flex items-center gap-4 p-2 rounded-2xl transition-colors">
                <div className="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600 shrink-0">
                  <Contact size={22} />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink-3">Código de usuario</p>
                  <p className="text-base font-extrabold text-ink font-mono tracking-normal">{codigo}</p>
                </div>
              </div>
            </div>

            {/* Right: Ashi 3D illustration */}
            <div className="relative flex justify-center items-center py-4">
              <div className="absolute w-64 h-64 rounded-full bg-violet-50 -z-0 opacity-90" />
              <img
                src="/illustrations/optimized/family-ashi-wave-v88-640-7b2299d9a4.webp"
                alt="Ashi Robot"
                className="relative z-10 w-52 sm:w-60 h-auto object-contain select-none"
              />
            </div>
          </div>

          {/* Card Bottom: Admin info pill */}
          <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4 flex items-center gap-3 text-sm text-violet-700 font-medium">
            <div className="w-6 h-6 rounded-full border-2 border-violet-600 flex items-center justify-center font-bold text-xs shrink-0">
              <Info size={14} className="text-violet-600" />
            </div>
            <span>Para cambiar tus datos de cuenta, escribe a Administración desde Mis incidencias y elige «Acceso a mi cuenta y permisos familiares».</span>
          </div>
        </Crd>
      )}

      {tab === "hijos" && (
        <Crd className="p-6 sm:p-8">
          <PadreConfigHijos
            padrePlan="familia"
            childList={childList}
            setShowPlanUpgradeModal={state.setShowPlanUpgradeModal}
            setShowAddChildModal={setShowAddChildModal}
            setEditChild={setEditChild}
            setDeleteChild={setDeleteChild}
          />
        </Crd>
      )}

      {tab === "notificaciones" && (
        <Crd className="p-6 sm:p-8 space-y-4">
          <NotificationPreferences />
        </Crd>
      )}

      {tab === "privacidad" && (
        <Crd className="p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Privacidad y consentimientos</h2>
            <p className="text-sm text-ink-2 leading-relaxed max-w-prose mt-1">
              Gestiona aquí, por cada hijo, la autorización opcional para el reconocimiento de voz en sesiones clínicas y juegos de voz. El audio se procesa temporalmente y no se conserva como archivo.
            </p>
          </div>

          <RemoteFeedback
            pending={state.patientsPending}
            error={state.patientsError}
            retry={state.retryPatients}
          />

          {!state.patientsPending && !state.patientsError && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {childList.length > 0 ? (
                childList.map((child) => (
                  <FamilyConsentManager
                    key={child.id}
                    patientId={child.id}
                    patientName={child.name}
                  />
                ))
              ) : (
                <p className="md:col-span-2 rounded-2xl bg-surface-2 border border-line p-4 text-xs font-medium text-ink-2">
                  Registra a tus hijos en la pestaña "Mis hijos" para gestionar sus consentimientos individuales.
                </p>
              )}
            </div>
          )}
        </Crd>
      )}

      {tab === "seguridad" && (
        <Crd className="p-6 sm:p-8">
          <PadreConfigSeguridad
            pwCurrent={state.pwCurrent}
            setPwCurrent={state.setPwCurrent}
            pwNew={state.pwNew}
            setPwNew={state.setPwNew}
            pwConfirm={state.pwConfirm}
            setPwConfirm={state.setPwConfirm}
            setShow2FA={(open) => {
              state.setShow2FA(open);
              setTwoFactorRefreshKey((k) => k + 1);
            }}
            refreshKey={twoFactorRefreshKey}
            setShowDeleteAccount={state.setShowDeleteAccount}
            showToast={state.showToast}
            pwSaving={state.pwSaving}
            handleSavePassword={state.handleSavePassword}
          />
        </Crd>
      )}

      {/* Modals */}
      {state.showAddChildModal && (
        <PadreConfigShowAddChildModal
          setShowAddChildModal={setShowAddChildModal}
          setNewCN={state.setNewCN}
          setNewCA={state.setNewCA}
          newCA={state.newCA}
          setNewBirth={state.setNewBirth}
          setNewAvatar={state.setNewAvatar}
          newAvatar={state.newAvatar}
          avatarOptions={state.avatarOptions}
          newCN={state.newCN}
          newBirth={state.newBirth}
          setChildList={state.setChildList}
          showToast={state.showToast}
        />
      )}
      {editChild && (
        <PadreConfigEditChild
          editChild={editChild}
          setEditChild={setEditChild}
          setChildList={state.setChildList}
          showToast={state.showToast}
        />
      )}
      {deleteChild && (
        <PadreConfigDeleteChild
          deleteChild={deleteChild}
          setDeleteChild={setDeleteChild}
          setChildList={state.setChildList}
          showToast={state.showToast}
        />
      )}
      {state.show2FA && (
        <PadreConfigShow2FA
          setShow2FA={(open) => {
            state.setShow2FA(open);
            setTwoFactorRefreshKey((k) => k + 1);
          }}
          onStatusChange={() => setTwoFactorRefreshKey((k) => k + 1)}
          setTwoFADone={state.setTwoFADone}
          twoFADone={state.twoFADone}
          showToast={state.showToast}
        />
      )}
      {state.showDeleteAccount && (
        <PadreConfigShowDeleteAccount
          setShowDeleteAccount={state.setShowDeleteAccount}
          setDeleteConfirm={state.setDeleteConfirm}
          deleteConfirm={state.deleteConfirm}
          showToast={state.showToast}
        />
      )}
    </PageShell>
  );
}
