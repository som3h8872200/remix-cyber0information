import React, { useState, useEffect } from 'react';
import { Server, Edit2, Check, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LabProfile } from '../types/cyber';
import { TargetVariables } from '../services/storage';

interface TargetBarProps {
  profiles: LabProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string) => void;
  onDeleteProfile: (id: string) => void;
  vars: TargetVariables;
  onUpdateVars: (vars: TargetVariables) => void;
}

export const TargetBar: React.FC<TargetBarProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile,
  vars,
  onUpdateVars,
}) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingProfile, setIsAddingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [localVars, setLocalVars] = useState<TargetVariables>(vars);

  useEffect(() => {
    setLocalVars(vars);
  }, [vars, activeProfileId]);

  const handleSave = () => {
    onUpdateVars(localVars);
    setIsEditing(false);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    onCreateProfile(newProfileName.trim());
    setNewProfileName('');
    setIsAddingProfile(false);
  };

  return (
    <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm transition-colors">
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Server className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>{t('targetBar.activeContext')}</span>
        </span>

        {/* Profile Selector Dropdown */}
        <div className="flex items-center gap-1.5">
          <select
            value={activeProfileId}
            onChange={(e) => onSelectProfile(e.target.value)}
            aria-label={t('targetBar.selectProfile')}
            className="bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsAddingProfile(!isAddingProfile)}
            aria-label={t('targetBar.newProfile')}
            title={t('targetBar.newProfile')}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/20 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {profiles.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteProfile(activeProfileId)}
              aria-label={t('targetBar.deleteProfile')}
              title={t('targetBar.deleteProfile')}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-red-500/20 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {isAddingProfile && (
          <form onSubmit={handleCreate} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder={t('targetBar.profileName')}
              aria-label={t('targetBar.profileName')}
              className="w-36 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              aria-label={t('common.add')}
              className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded font-bold text-xs"
            >
              {t('common.add')}
            </button>
            <button
              type="button"
              onClick={() => setIsAddingProfile(false)}
              aria-label={t('common.cancel')}
              className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>

      {!isEditing ? (
        <div className="flex items-center gap-4 flex-wrap text-slate-700 dark:text-slate-300 font-mono">
          <div dir="ltr">
            <span className="text-slate-500 dark:text-slate-400">Target IP: </span>
            <strong className="text-emerald-700 dark:text-emerald-400 font-bold">{vars.targetIp}</strong>
          </div>
          <div dir="ltr">
            <span className="text-slate-500 dark:text-slate-400">Domain: </span>
            <strong className="text-cyan-700 dark:text-cyan-400">{vars.targetDomain}</strong>
          </div>
          <div dir="ltr">
            <span className="text-slate-500 dark:text-slate-400">LHOST: </span>
            <strong className="text-amber-700 dark:text-amber-400">{vars.attackerIp}</strong>
          </div>
          <div dir="ltr">
            <span className="text-slate-500 dark:text-slate-400">LPORT: </span>
            <strong className="text-amber-700 dark:text-amber-400">{vars.attackerPort}</strong>
          </div>

          <button
            type="button"
            onClick={() => {
              setLocalVars(vars);
              setIsEditing(true);
            }}
            aria-label={t('targetBar.changeVars')}
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors ms-2 font-sans"
          >
            <Edit2 className="w-3 h-3" />
            <span>{t('targetBar.changeVars')}</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 flex-wrap font-mono" dir="ltr">
          <input
            type="text"
            value={localVars.targetIp}
            onChange={(e) => setLocalVars({ ...localVars, targetIp: e.target.value })}
            placeholder="Target IP"
            aria-label="Target IP"
            className="w-28 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-emerald-700 dark:text-emerald-400 text-xs text-start"
          />
          <input
            type="text"
            value={localVars.targetDomain}
            onChange={(e) => setLocalVars({ ...localVars, targetDomain: e.target.value })}
            placeholder="Target Domain"
            aria-label="Target Domain"
            className="w-28 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-cyan-700 dark:text-cyan-400 text-xs text-start"
          />
          <input
            type="text"
            value={localVars.attackerIp}
            onChange={(e) => setLocalVars({ ...localVars, attackerIp: e.target.value })}
            placeholder="Attacker IP"
            aria-label="Attacker IP"
            className="w-28 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-amber-700 dark:text-amber-400 text-xs text-start"
          />
          <input
            type="text"
            value={localVars.attackerPort}
            onChange={(e) => setLocalVars({ ...localVars, attackerPort: e.target.value })}
            placeholder="Port"
            aria-label="Listener Port"
            className="w-16 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-amber-700 dark:text-amber-400 text-xs text-start"
          />
          <button
            type="button"
            onClick={handleSave}
            aria-label={t('targetBar.update')}
            className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded font-bold text-xs flex items-center gap-1 font-sans"
          >
            <Check className="w-3 h-3" />
            <span>{t('targetBar.update')}</span>
          </button>
        </div>
      )}
    </div>
  );
};
