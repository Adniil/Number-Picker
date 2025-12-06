import React from 'react';
import { AppSettings, GroupingMode } from '../types';
import Button from './Button';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
  resetHistory: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave, resetHistory }) => {
  const [localSettings, setLocalSettings] = React.useState<AppSettings>(settings);

  // Sync when opening
  React.useEffect(() => {
    if (isOpen) {
      setLocalSettings(settings);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleChange = (field: string, value: any) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setLocalSettings(prev => ({
        ...prev,
        [parent]: {
          ...(prev as any)[parent],
          [child]: parseInt(value) || 0
        }
      }));
    } else {
      setLocalSettings(prev => ({
        ...prev,
        [field]: parseInt(value) || 0
      }));
    }
  };

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-[scaleIn_0.2s_ease-out]">
        <div className="bg-indigo-600 p-6 text-white">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
            Settings
          </h2>
        </div>
        
        <div className="p-6 space-y-6">
          
          {/* Ranges */}
          <div className="space-y-4">
             <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Class Range</label>
                <div className="flex items-center gap-3">
                  <div className="relative w-full">
                     <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">Start</span>
                     <input 
                      type="number" 
                      value={localSettings.range.start}
                      onChange={(e) => handleChange('range.start', e.target.value)}
                      className="w-full pl-12 p-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-center font-bold text-lg"
                    />
                  </div>
                  <span className="text-slate-400 font-bold">~</span>
                  <div className="relative w-full">
                     <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">End</span>
                     <input 
                      type="number" 
                      value={localSettings.range.end}
                      onChange={(e) => handleChange('range.end', e.target.value)}
                      className="w-full pl-12 p-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-center font-bold text-lg"
                    />
                  </div>
                </div>
             </div>

             <div className="space-y-2 pt-2">
                 <label className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex justify-between">
                    <span>First Girl Number</span>
                    <span className="text-xs text-indigo-500 normal-case">Before this number = Boys</span>
                 </label>
                 <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="w-8 h-8 rounded-full bg-pink-500 flex items-center justify-center text-white font-bold text-sm">G</div>
                    <input 
                      type="number" 
                      value={localSettings.girlStartNumber}
                      onChange={(e) => handleChange('girlStartNumber', e.target.value)}
                      className="flex-1 p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-pink-500 outline-none"
                    />
                 </div>
                 <p className="text-xs text-slate-400">
                    Example: If set to 21, numbers 1-20 are Boys, 21+ are Girls.
                 </p>
             </div>

             <div className="space-y-2 pt-2">
                 <label className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                    Number of Groups
                 </label>
                 <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm">#</div>
                    <input 
                      type="number" 
                      min="1"
                      max="20"
                      value={localSettings.numberOfGroups}
                      onChange={(e) => handleChange('numberOfGroups', e.target.value)}
                      className="flex-1 p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                 </div>
                 <p className="text-xs text-slate-400">
                    Used for the Random Grouping mode.
                 </p>
             </div>
          </div>

          <div className="pt-4 flex flex-col gap-3 border-t border-slate-100">
             <Button variant="danger" size="sm" onClick={() => {
                 if(window.confirm('Are you sure you want to reset all history?')) {
                     resetHistory();
                     onClose();
                 }
             }}>
                Reset All History
             </Button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Changes</Button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;