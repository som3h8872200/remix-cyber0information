import React, { useState } from 'react';
import { Server, Edit2, Check, Radio } from 'lucide-react';
import { TargetVariables } from '../services/storage';

interface TargetBarProps {
  vars: TargetVariables;
  onUpdateVars: (vars: TargetVariables) => void;
}

export const TargetBar: React.FC<TargetBarProps> = ({ vars, onUpdateVars }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localVars, setLocalVars] = useState(vars);

  const handleSave = () => {
    onUpdateVars(localVars);
    setIsEditing(false);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2.5">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="font-semibold text-slate-200 flex items-center gap-1.5">
          <Server className="w-4 h-4 text-emerald-400" />
          <span>أهداف المعمل النشطة (Live Lab Context):</span>
        </span>
      </div>

      {!isEditing ? (
        <div className="flex items-center gap-4 flex-wrap text-slate-300 font-mono">
          <div>
            <span className="text-slate-400">Target IP: </span>
            <strong className="text-emerald-400 font-bold">{vars.targetIp}</strong>
          </div>
          <div>
            <span className="text-slate-400">Domain: </span>
            <strong className="text-cyan-400">{vars.targetDomain}</strong>
          </div>
          <div>
            <span className="text-slate-400">LHOST: </span>
            <strong className="text-amber-400">{vars.attackerIp}</strong>
          </div>
          <div>
            <span className="text-slate-400">LPORT: </span>
            <strong className="text-amber-400">{vars.attackerPort}</strong>
          </div>

          <button
            onClick={() => {
              setLocalVars(vars);
              setIsEditing(true);
            }}
            className="text-xs text-slate-400 hover:text-emerald-400 flex items-center gap-1 transition-colors ml-2"
          >
            <Edit2 className="w-3 h-3" />
            <span>تغيير الـ IP</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 flex-wrap font-mono">
          <input
            type="text"
            value={localVars.targetIp}
            onChange={(e) => setLocalVars({ ...localVars, targetIp: e.target.value })}
            placeholder="Target IP"
            className="w-28 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-emerald-400 text-xs"
          />
          <input
            type="text"
            value={localVars.targetDomain}
            onChange={(e) => setLocalVars({ ...localVars, targetDomain: e.target.value })}
            placeholder="Target Domain"
            className="w-28 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-cyan-400 text-xs"
          />
          <input
            type="text"
            value={localVars.attackerIp}
            onChange={(e) => setLocalVars({ ...localVars, attackerIp: e.target.value })}
            placeholder="Attacker IP"
            className="w-28 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-400 text-xs"
          />
          <input
            type="text"
            value={localVars.attackerPort}
            onChange={(e) => setLocalVars({ ...localVars, attackerPort: e.target.value })}
            placeholder="Port"
            className="w-16 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-400 text-xs"
          />
          <button
            onClick={handleSave}
            className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded font-bold text-xs flex items-center gap-1"
          >
            <Check className="w-3 h-3" />
            <span>تحديث</span>
          </button>
        </div>
      )}
    </div>
  );
};
