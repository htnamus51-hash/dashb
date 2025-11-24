import { useEffect, useState } from 'react';
import { Home, Layers, BarChart3, Settings, User, Bell, Map, Database, Users, Camera, History } from 'lucide-react';
// @ts-ignore - logo.jpeg exists in assets folder, TypeScript can't resolve it but Vite handles it fine
import logo from '../assets/logo.jpeg';

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8008';

interface SidebarProps {
  currentView: 'dashboard' | 'analytics' | 'billing' | 'login' | 'documents' | 'notifications' | 'settings' | 'queue' | 'camera' | 'visit-history';
  onViewChange: (view: 'dashboard' | 'analytics' | 'billing' | 'login' | 'documents' | 'notifications' | 'settings' | 'queue' | 'camera' | 'visit-history') => void;
}

export function Sidebar({ currentView, onViewChange }: SidebarProps) {
  const [queueCount, setQueueCount] = useState<number>(0);

  useEffect(() => {
    const handler = (e: any) => {
      const val = e && e.detail ? Number(e.detail) : 0;
      if (!Number.isNaN(val)) setQueueCount(val);
    };
    window.addEventListener('queueCount', handler as EventListener);

    // initial fetch to show count
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/appointments`);
        if (!res.ok) return;
        const j = await res.json();
        const list = Array.isArray(j.appointments) ? j.appointments : [];
        // Only count unseen appointments
        const unseenCount = list.filter((a: any) => !a.seen).length;
        setQueueCount(unseenCount);
      } catch (e) {}
    })();

    return () => window.removeEventListener('queueCount', handler as EventListener);
  }, []);
  return (
    <div className="fixed left-0 top-0 h-full w-16 bg-[#0a0a0a] border-r border-[#2a2a2a] flex flex-col items-center py-4 z-50">
      {/* Logo */}
      <div className="w-10 h-10 mb-8 overflow-hidden">
        <img src={logo} alt="Chakravue logo" className="w-10 h-10 rounded-full object-cover" />
      </div>

      {/* Navigation Icons */}
      <nav className="flex flex-col gap-6 flex-1">
        <button 
          onClick={() => onViewChange('login')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'login' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <User className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('dashboard')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'dashboard' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Home className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('analytics')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'analytics' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('billing')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'billing' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Database className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('documents')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'documents' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Layers className="w-5 h-5" />
        </button>
        <button 
          onClick={() => {
            // TODO: Add notification functionality here
            console.log('Notifications clicked - functionality to be added');
          }}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]`}
          title="Notifications (Coming soon)"
        >
          <Bell className="w-5 h-5" />
        </button>
        {/* Patients Queue button - opens the live appointments queue */}
        <button
          onClick={(e) => {
            // Navigate to queue view instead of dispatching an event
            onViewChange('queue');
          }}
          title="Patients Queue"
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]`}
        >
          <div className="relative w-full h-full flex items-center justify-center">
            <Users className="w-5 h-5" />
            {queueCount > 0 && (
              <span style={{ top: -6, right: -6 }} className="absolute inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-semibold leading-none text-black bg-[#D4A574] rounded">
                {queueCount > 99 ? '99+' : queueCount}
              </span>
            )}
          </div>
        </button>
        {/* Camera button - opens document submission with camera option */}
        <button
          onClick={() => {
            onViewChange('camera');
          }}
          title="Camera Documents"
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'camera' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
        >
          <Camera className="w-5 h-5" />
        </button>
        <button 
          onClick={() => onViewChange('visit-history')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'visit-history' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="Visit History"
        >
          <History className="w-5 h-5" />
        </button>
      </nav>

      {/* Bottom Icons */}
      <div className="flex flex-col gap-4">
        <button 
          onClick={() => onViewChange('settings')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            currentView === 'settings' 
              ? 'bg-[#D4A574] text-[#0a0a0a]' 
              : 'text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]'
          }`}
          title="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
        <button 
          onClick={() => {
            // TODO: Add profile/account functionality here
            console.log('Profile clicked - functionality to be added');
          }}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all text-[#8B8B8B] hover:bg-[#1a1a1a] hover:text-[#D4A574]`}
          title="Profile (Coming soon)"
        >
          <User className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}