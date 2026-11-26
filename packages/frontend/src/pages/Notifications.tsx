import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Info,
  Check
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data || []);
    } catch (err) {
      console.warn('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkReadAll = async () => {
    try {
      await api.post('/notifications/read-all');
      fetchNotifications();
    } catch (err) {
      console.warn('Failed to mark read:', err);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Notifications & Alerts
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-Time Diagnostic & Sentinel Security Updates
          </p>
        </div>
        <button
          onClick={handleMarkReadAll}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-300 text-xs font-semibold transition"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Mark All Read</span>
        </button>
      </div>

      <Card title="Activity Stream">
        {loading ? (
          <p className="text-xs text-slate-400 py-6 text-center">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-xs">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No new notifications at this time.</p>
          </div>
        ) : (
          <div className="divide-y divide-indigo-950/60">
            {notifications.map((n) => (
              <div key={n._id} className="py-3.5 flex items-start gap-3 text-xs">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-cyan-400 shrink-0">
                  <Info className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-white">{n.title}</p>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {new Date(n.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-slate-400 mt-1">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

