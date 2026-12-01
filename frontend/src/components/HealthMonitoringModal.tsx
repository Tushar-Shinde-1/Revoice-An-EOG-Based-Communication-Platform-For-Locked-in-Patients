import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  Activity, 
  Battery, 
  Wifi, 
  CheckCircle2, 
  Clock, 
  X, 
  UserCheck,
  RefreshCw
} from 'lucide-react';
import { apiService } from '../services/apiService';
import type { PatientRequestData, HealthTelemetryData } from '../services/apiService';
import { socketService } from '../services/socketService';
import { eyeInputManager } from '../services/eyeInputManager';

interface HealthMonitoringModalProps {
  isOpen: boolean;
  onClose: () => void;
  saccadeStats: { left: number; right: number; blinks: number };
}

export const HealthMonitoringModal: React.FC<HealthMonitoringModalProps> = ({
  isOpen,
  onClose,
  saccadeStats
}) => {
  const [requests, setRequests] = useState<PatientRequestData[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [healthData, setHealthData] = useState<HealthTelemetryData>({
    blinkRatePerMinute: 15,
    saccadeCount: { left: saccadeStats.left, right: saccadeStats.right },
    batteryPercentage: 94,
    signalQuality: 'good',
    connectionType: 'simulator',
    deviceState: 'active'
  });

  const deviceStatus = eyeInputManager.getStatus();

  const fetchRecentRequests = async () => {
    setLoading(true);
    try {
      const [data, latestHealth] = await Promise.all([
        apiService.getRequests(),
        apiService.getLatestHealth()
      ]);
      setRequests(Array.isArray(data) ? data.filter(Boolean) : []);
      if (latestHealth) {
        setHealthData(prev => ({
          ...prev,
          ...latestHealth,
          saccadeCount: latestHealth.saccadeCount || prev.saccadeCount
        }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRecentRequests();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Subscribe to live socket events
  useEffect(() => {
    const unsubNew = socketService.onNewRequest(newReq => {
      if (!newReq) return;
      setRequests(prev => {
        if (newReq._id && prev.some(r => r._id === newReq._id)) return prev;
        return [newReq, ...prev];
      });
    });

    const unsubAttended = socketService.onRequestAttended(updatedReq => {
      if (!updatedReq?._id) return;
      setRequests(prev => prev.map(r => r._id === updatedReq._id ? updatedReq : r));
    });

    const unsubTelemetry = socketService.onHealthTelemetry(telemetry => {
      if (!telemetry) return;
      setHealthData(prev => ({
        ...prev,
        ...telemetry,
        saccadeCount: telemetry.saccadeCount || prev.saccadeCount
      }));
    });

    return () => {
      unsubNew();
      unsubAttended();
      unsubTelemetry();
    };
  }, []);

  const handleMarkAttended = async (id?: string) => {
    if (!id) return;
    const ok = await apiService.attendRequest(id, 'Nurse / Caregiver');
    if (ok) {
      setRequests(prev => prev.map(r => r._id === id ? { ...r, status: 'attended', attendedBy: 'Nurse / Caregiver', attendedAt: new Date().toISOString() } : r));
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-md"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] rounded-3xl bg-surface border border-strong shadow-2xl flex flex-col overflow-hidden animate-in duration-200"
      >
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-inset shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200 shrink-0">
              <Activity size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="text-xl font-bold text-ink truncate">Caregiver Health & Request Monitoring</h3>
              <p className="text-xs text-secondary truncate">Real-time patient vitals, hardware diagnostics & communication log</p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close health monitoring modal"
            className="p-2 rounded-xl bg-surface hover:bg-subtle border border-hairline text-secondary hover:text-ink transition-all cursor-pointer shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 min-h-0">
          
          {/* Top Vitals & Hardware Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            
            {/* Patient State */}
            <div className="p-4 rounded-2xl bg-inset border border-hairline flex flex-col gap-1 min-w-0">
              <span className="text-xs text-secondary flex items-center gap-1.5">
                <Heart size={14} className="text-red-600 shrink-0" /> Patient Status
              </span>
              <span className="text-xl font-bold text-emerald-700 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0"></span>
                Active / Awake
              </span>
              <span className="text-[11px] text-muted">Communicating via Eyes</span>
            </div>

            {/* Saccade & Eye Movements */}
            <div className="p-4 rounded-2xl bg-inset border border-hairline flex flex-col gap-1 min-w-0">
              <span className="text-xs text-secondary flex items-center gap-1.5">
                <Activity size={14} className="text-teal-700 shrink-0" /> Eye Activity
              </span>
              <span className="text-xl font-bold text-ink font-mono">
                L: {saccadeStats.left} | R: {saccadeStats.right}
              </span>
              <span className="text-[11px] text-muted">Blinks: {saccadeStats.blinks} detected</span>
            </div>

            {/* Board Battery */}
            <div className="p-4 rounded-2xl bg-inset border border-hairline flex flex-col gap-1 min-w-0">
              <span className="text-xs text-secondary flex items-center gap-1.5">
                <Battery size={14} className="text-emerald-700 shrink-0" /> NPG Lite Battery
              </span>
              <span className="text-xl font-bold text-ink font-mono">
                {healthData.batteryPercentage ?? 94}%
              </span>
              <span className="text-[11px] text-emerald-700 font-medium">Normal (LiPo 1S ~4.0V)</span>
            </div>

            {/* Hardware Link */}
            <div className="p-4 rounded-2xl bg-inset border border-hairline flex flex-col gap-1 min-w-0">
              <span className="text-xs text-secondary flex items-center gap-1.5">
                <Wifi size={14} className="text-blue-700 shrink-0" /> Hardware Signal
              </span>
              <span className="text-lg font-bold text-blue-700 capitalize truncate">
                {deviceStatus.deviceName}
              </span>
              <span className="text-[11px] text-muted capitalize">
                Mode: {deviceStatus.connectionType}
              </span>
            </div>
          </div>

          {/* Patient Requests & History Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-ink flex items-center gap-2">
                <Clock size={16} className="text-teal-700" />
                Live Patient Requests Feed
              </h4>
              <button
                onClick={fetchRecentRequests}
                className="text-xs text-teal-700 hover:text-teal-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {requests.length === 0 ? (
                <div className="text-center py-8 text-muted text-sm">
                  No communication requests logged yet today.
                </div>
              ) : (
                requests.map((req, idx) => {
                  const isEmergency = req.urgency === 'emergency';
                  const isAttended = req.status === 'attended';
                  const categoryBadge = isEmergency
                    ? 'SOS'
                    : (typeof req.category === 'string' && req.category.length > 0
                        ? req.category[0].toUpperCase()
                        : 'R');
                  const formattedTime = req.createdAt && !Number.isNaN(Date.parse(req.createdAt))
                    ? new Date(req.createdAt).toLocaleTimeString()
                    : 'Just now';

                  return (
                    <div
                      key={req._id ?? `${req.label || 'req'}-${idx}`}
                      className={`
                        p-3.5 rounded-xl border flex items-center justify-between gap-4 transition-all
                        ${isEmergency ? 'bg-red-50 border-red-300' : isAttended ? 'bg-inset border-hairline' : 'bg-surface border-teal-300 shadow-xs'}
                      `}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`
                          w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0
                          ${isEmergency ? 'bg-red-600 text-white' : isAttended ? 'bg-subtle text-secondary' : 'bg-teal-50 text-teal-800 border border-teal-200'}
                        `}>
                          {categoryBadge}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-ink text-sm md:text-base">{req.label || 'Patient Request'}</span>
                            {isEmergency && (
                              <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold uppercase">
                                Urgent
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-secondary italic">"{req.speechText || ''}"</p>
                          <span className="text-[10px] text-muted">
                            {formattedTime}
                          </span>
                        </div>
                      </div>

                      {/* Attend Action Button */}
                      <div className="shrink-0">
                        {isAttended ? (
                          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold whitespace-nowrap">
                            <CheckCircle2 size={16} /> Attended
                          </div>
                        ) : (
                          <button
                            onClick={() => handleMarkAttended(req._id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-all shadow-xs whitespace-nowrap"
                          >
                            <UserCheck size={14} /> Mark Attended
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-hairline bg-inset flex items-center justify-between text-xs text-muted shrink-0">
          <span>Locked-In Syndrome Caregiver Monitoring Console</span>
          <span>Port 5000 API • WebSocket Live</span>
        </div>
      </div>
    </div>
  );
};
