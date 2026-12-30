import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { sanitizeHandle } from '../auth/profileService';
import { sanitizePlayerName } from '../pvp/pvpUtils';
import { DEFAULT_AVATARS } from '../config/avatars';
import type { StreakStats } from '../utils/streaks';
import { CrownIcon, SkullIcon, TrophyIcon } from './StatIcons';
import { ActionButton } from './ActionButton';

interface ProfileModalProps {
  open: boolean;
  streaks: StreakStats;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  streaks,
  onClose,
}) => {
  const { user, profile, loading, isConfigured, signInWithGoogle, signOut, saveProfile, uploadAvatar } =
    useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [iconMenuOpen, setIconMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(profile?.displayName ?? '');
    setHandle(profile?.handle ?? '');
    setAvatarUrl(profile?.avatarUrl ?? null);
    setIconMenuOpen(false);
    setError(null);
    setSavedMsg(null);
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (iconMenuOpen) {
          setIconMenuOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, iconMenuOpen, onClose]);

  if (!open) return null;

  const selectedDefault = DEFAULT_AVATARS.find((av) => av.url === avatarUrl) ?? null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    const res = await uploadAvatar(file);
    setUploading(false);
    if (!res.ok || !res.url) {
      setError(res.error ?? 'Could not upload photo.');
      return;
    }
    setAvatarUrl(res.url);
    setSavedMsg('Photo ready. Press Save.');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setBusy(true);
    const res = await saveProfile({ displayName: name, handle, avatarUrl });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not save profile.');
      return;
    }
    setSavedMsg('Saved!');
    window.setTimeout(() => onClose(), 500);
  };

  const handleGoogle = () => {
    setError(null);
    const res = signInWithGoogle();
    if (!res.ok) setError(res.error ?? 'Could not start Google sign in.');
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card profile-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <h2 id="profile-modal-title" className="modal-title">
            Profile
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close profile"
          >
            <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
        </div>

        {loading ? (
          <p className="profile-note">Loading profile...</p>
        ) : !user ? (
          <div className="profile-signin-box">
            <div className="profile-signin-avatar" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="profile-placeholder-svg" fill="currentColor">
                <path d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zm0 2.2c-4 0-7.5 2-7.5 4.8v1.2h15V19c0-2.8-3.5-4.8-7.5-4.8z" />
              </svg>
            </div>
            <p className="profile-signin-copy">
              Create your chess profile, use pfps, save your streaks, and more.
            </p>
            <button
              type="button"
              className="google-signin-btn"
              onClick={handleGoogle}
              disabled={!isConfigured}
            >
              <svg viewBox="0 0 24 24" className="google-g-svg" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              <span>Continue with Google</span>
            </button>
            {error && <p className="pvp-error">{error}</p>}
          </div>
        ) : (
          <form className="profile-form" onSubmit={handleSave}>
            <div className="profile-avatar-row">
              <button
                type="button"
                className="profile-avatar-picker"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                title="Change profile photo"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile avatar" className="profile-avatar-img" />
                ) : (
                  <span className="profile-avatar-initial">
                    {(name || 'P').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="profile-avatar-badge">{uploading ? '...' : 'Edit'}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                hidden
                onChange={handleFileChange}
              />

              <div className="profile-stats-mini">
                <span className="profile-mini-stat">
                  <CrownIcon className="profile-mini-svg" />
                  {streaks.totalWins}
                </span>
                <span className="profile-mini-stat">
                  <SkullIcon className="profile-mini-svg" />
                  {streaks.totalLosses}
                </span>
                <span className="profile-mini-stat">
                  <TrophyIcon className="profile-mini-svg" />
                  {streaks.bestWinStreak}
                </span>
              </div>
            </div>

            <div className="pvp-field">
              <div className="pvp-label-row">
                <span className="pvp-label">Default icons</span>
                <span className="pvp-name-hint">10 icons or upload</span>
              </div>
              <div className="profile-icon-dropdown">
                <button
                  type="button"
                  className={`profile-icon-trigger${iconMenuOpen ? ' is-open' : ''}`}
                  aria-expanded={iconMenuOpen}
                  aria-controls="profile-default-icon-panel"
                  onClick={() => setIconMenuOpen((v) => !v)}
                >
                  <span className="profile-icon-trigger-left">
                    {selectedDefault ? (
                      <img
                        src={selectedDefault.url}
                        alt=""
                        className="profile-icon-trigger-thumb"
                        draggable={false}
                      />
                    ) : (
                      <img
                        src={DEFAULT_AVATARS[0].url}
                        alt=""
                        className="profile-icon-trigger-thumb"
                        draggable={false}
                      />
                    )}
                    <span className="profile-icon-trigger-text">
                      {selectedDefault ? selectedDefault.label : 'Choose a default icon'}
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className={`profile-icon-chevron${iconMenuOpen ? ' is-open' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                {iconMenuOpen && (
                  <div
                    id="profile-default-icon-panel"
                    className="profile-default-panel"
                    role="radiogroup"
                    aria-label="Default profile pictures"
                  >
                    <div className="profile-default-grid">
                      {DEFAULT_AVATARS.map((av) => {
                        const selected = avatarUrl === av.url;
                        return (
                          <button
                            key={av.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={av.label}
                            title={av.label}
                            className={`profile-default-btn${selected ? ' is-selected' : ''}`}
                            onClick={() => {
                              setAvatarUrl(av.url);
                              setIconMenuOpen(false);
                              setError(null);
                              setSavedMsg(null);
                            }}
                          >
                            <img src={av.url} alt="" className="profile-default-img" draggable={false} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pvp-field">
              <div className="pvp-label-row">
                <label htmlFor="profile-name-input" className="pvp-label">
                  Name
                </label>
                <span className="pvp-name-hint">Up to 8 · A-Z _ * - @</span>
              </div>
              <input
                id="profile-name-input"
                type="text"
                className="pvp-input"
                placeholder="Player"
                value={name}
                onChange={(e) => setName(sanitizePlayerName(e.target.value))}
              />
            </div>

            <div className="pvp-field">
              <div className="pvp-label-row">
                <label htmlFor="profile-handle-input" className="pvp-label">
                  Handle
                </label>
                <span className="pvp-name-hint">3 to 16 · a-z 0-9 _</span>
              </div>
              <div className="profile-handle-wrap">
                <span className="profile-handle-at">@</span>
                <input
                  id="profile-handle-input"
                  type="text"
                  className="pvp-input profile-handle-input"
                  placeholder="your_handle"
                  value={handle}
                  onChange={(e) => setHandle(sanitizeHandle(e.target.value))}
                />
              </div>
            </div>

            {error && <p className="pvp-error">{error}</p>}
            {savedMsg && <p className="profile-saved-msg">{savedMsg}</p>}

            <div className="profile-actions-row">
              <ActionButton
                className="btn-secondary profile-signout-btn"
                confirm={{
                  title: 'Sign out?',
                  message: 'You can sign back in anytime.',
                  confirmLabel: 'Sign out',
                  variant: 'red',
                }}
                onAction={() => {
                  void signOut().then(() => onClose());
                }}
              >
                Sign out
              </ActionButton>
              <button type="submit" className="btn-play profile-save-btn" disabled={busy || uploading}>
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
