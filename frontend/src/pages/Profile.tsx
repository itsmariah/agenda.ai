import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MailWarning } from 'lucide-react';
import api, { apiErrorMessage } from '../lib/api';
import { resizeImage } from '../lib/resizeImage';
import { useAuthStore } from '../store/auth.store';
import { Button, Card, ConfirmDialog, Field, Input, PageHeader, PasswordInput } from '../components/ui';

export default function Profile() {
  const { user, updateUser, logout } = useAuthStore();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [avatarError, setAvatarError] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [cancellingEmail, setCancellingEmail] = useState(false);

  // Recarrega o usuário: o e-mail pode ter sido confirmado em outro dispositivo.
  useEffect(() => {
    api.get('/users/me').then(({ data }) => updateUser(data)).catch(() => {});
  }, [updateUser]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/users/me', { name, phone });
      updateUser({ ...user!, name: data.name, phone: data.phone });
      setProfileSuccess('Perfil atualizado com sucesso.');
    } catch (err: any) {
      setProfileError(err.response?.data?.message ?? 'Erro ao atualizar perfil.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAvatarError('');
    if (!file.type.startsWith('image/')) {
      setAvatarError('Selecione um arquivo de imagem.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('A imagem deve ter no máximo 5MB.');
      return;
    }

    setUploadingAvatar(true);
    try {
      const avatarUrl = await resizeImage(file);
      const { data } = await api.patch('/users/me/avatar', { avatarUrl });
      updateUser({ ...user!, avatarUrl: data.avatarUrl });
    } catch (err: any) {
      setAvatarError(err.response?.data?.message ?? 'Erro ao atualizar foto.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 6) {
      setPasswordError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('As senhas não coincidem.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setPasswordSuccess('Senha alterada com sucesso.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordError(err.response?.data?.message ?? 'Erro ao alterar senha.');
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmailError('');
    setEmailSuccess('');
    setSavingEmail(true);
    try {
      // O e-mail só muda depois que o novo endereço confirmar pelo link.
      const { data } = await api.post('/auth/change-email', { newEmail, currentPassword: emailPassword });
      updateUser({ ...user!, pendingEmail: data.pendingEmail });
      setEmailSuccess(data.message);
      setNewEmail('');
      setEmailPassword('');
    } catch (err) {
      setEmailError(apiErrorMessage(err, 'Erro ao pedir a troca de e-mail.'));
    } finally {
      setSavingEmail(false);
    }
  }

  async function handleCancelEmailChange() {
    setEmailError('');
    setEmailSuccess('');
    setCancellingEmail(true);
    try {
      await api.delete('/auth/change-email');
      updateUser({ ...user!, pendingEmail: null });
      setEmailSuccess('Troca de e-mail cancelada.');
    } catch (err) {
      setEmailError(apiErrorMessage(err, 'Erro ao cancelar a troca de e-mail.'));
    } finally {
      setCancellingEmail(false);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      await api.delete('/users/me');
      logout();
      navigate('/login');
    } finally {
      setDeletingAccount(false);
      setShowDeleteConfirm(false);
    }
  }

  return (
    <div className="p-8 max-w-2xl mx-auto w-full space-y-6">
      <PageHeader align="start" title="Meu perfil" />

      <Card className="flex items-center gap-4">
        <div className="relative w-16 h-16 shrink-0">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="w-16 h-16 rounded-full object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-accent-100 dark:bg-accent-400/15 text-accent-700 dark:text-accent-300 text-xl font-semibold flex items-center justify-center">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          )}
          {uploadingAvatar && (
            <div className="absolute inset-0 rounded-full bg-white/70 dark:bg-slate-900/70 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-accent-600 dark:border-accent-400 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAvatar}
          >
            Trocar foto
          </Button>
          {avatarError && <p className="text-red-500 dark:text-red-400 text-sm mt-2">{avatarError}</p>}
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold text-gray-900 dark:text-slate-100 mb-4">Meus dados</h2>
        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <Field label="Nome">
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="Telefone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-9999" />
          </Field>

          {profileError && <p className="text-red-500 dark:text-red-400 text-sm">{profileError}</p>}
          {profileSuccess && <p className="text-green-600 dark:text-green-400 text-sm">{profileSuccess}</p>}

          <Button type="submit" loading={savingProfile} loadingText="Salvando...">
            Salvar dados
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-gray-900 dark:text-slate-100">Alterar e-mail</h2>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 mb-4">
          E-mail atual: <span className="font-medium text-gray-700 dark:text-slate-300">{user?.email}</span>
        </p>

        {user?.pendingEmail && (
          <div className="mb-4 flex items-start gap-3 rounded-lg border border-amber-200 dark:border-amber-400/20 bg-amber-50 dark:bg-amber-400/5 p-3">
            <MailWarning size={18} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="flex-1 text-sm">
              <p className="text-amber-900 dark:text-amber-100">
                Aguardando confirmação de <span className="font-medium">{user.pendingEmail}</span>.
              </p>
              <p className="text-amber-800/80 dark:text-amber-200/70 mt-0.5">
                Abra o link enviado para esse endereço. Até lá, continue entrando com o e-mail atual.
              </p>
            </div>
            <Button type="button" variant="secondary" size="sm" loading={cancellingEmail} loadingText="Cancelando..." onClick={handleCancelEmailChange}>
              Cancelar
            </Button>
          </div>
        )}

        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <Field label="Novo e-mail">
            <Input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="seu@email.com"
            />
          </Field>
          <Field label="Senha atual (para confirmar)">
            <PasswordInput
              value={emailPassword}
              onChange={(e) => setEmailPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </Field>

          {emailError && <p className="text-red-500 dark:text-red-400 text-sm">{emailError}</p>}
          {emailSuccess && <p className="text-green-600 dark:text-green-400 text-sm">{emailSuccess}</p>}

          <Button type="submit" loading={savingEmail} loadingText="Enviando...">
            {user?.pendingEmail ? 'Enviar para outro e-mail' : 'Enviar link de confirmação'}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-gray-900 dark:text-slate-100 mb-4">Alterar senha</h2>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <Field label="Senha atual">
            <PasswordInput
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </Field>
          <Field label="Nova senha">
            <PasswordInput
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </Field>
          <Field label="Confirmar nova senha">
            <PasswordInput
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </Field>

          {passwordError && <p className="text-red-500 dark:text-red-400 text-sm">{passwordError}</p>}
          {passwordSuccess && <p className="text-green-600 dark:text-green-400 text-sm">{passwordSuccess}</p>}

          <Button type="submit" loading={savingPassword} loadingText="Salvando...">
            Alterar senha
          </Button>
        </form>
      </Card>

      {user?.role === 'CLIENT' && (
        <Card>
          <h2 className="font-semibold text-gray-900 dark:text-slate-100">Zona de risco</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            Excluir sua conta apaga permanentemente seu perfil e histórico de agendamentos. Essa
            ação não pode ser desfeita.
          </p>
          <Button variant="danger" size="sm" className="mt-4" onClick={() => setShowDeleteConfirm(true)}>
            Excluir conta
          </Button>
        </Card>
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Excluir conta"
        message="Tem certeza que deseja excluir sua conta? Essa ação é permanente e vai apagar seu perfil e histórico de agendamentos."
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteConfirm(false)}
        loading={deletingAccount}
      />
    </div>
  );
}
