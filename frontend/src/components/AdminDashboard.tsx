import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Lock, LogOut, Plus, Trash2, Edit3, CheckCircle2, 
  AlertTriangle, Phone, Clock, ArrowRight, UserCheck, RefreshCw, 
  Layers, Users, Sliders, X, Building2, Share2, Copy, Check
} from 'lucide-react';
import api from '../services/api';
import { Community, Grievance } from '../types';

export interface RoutingRule {
  id: number;
  community_id: number;
  category: string;
  assigned_resolver: string;
  resolver_role: string;
  resolver_phone: string;
  escalation_contact: string;
  escalation_hours: number;
  is_active: boolean;
}

interface AdminDashboardProps {
  communities: Community[];
  selectedCommunity: Community | null;
  onSelectCommunity?: (community: Community) => void;
  grievances: Grievance[];
  onRefreshData: () => void;
  onOpenCreateCommunity?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  communities,
  selectedCommunity,
  onSelectCommunity,
  grievances,
  onRefreshData,
  onOpenCreateCommunity,
}) => {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!localStorage.getItem('vaani_admin_token');
  });
  const [adminUser, setAdminUser] = useState<string>(() => {
    return localStorage.getItem('vaani_admin_user') || 'Administrator';
  });
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Routing Rules State
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [isLoadingRules, setIsLoadingRules] = useState(false);

  // New Rule Form Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [formCategory, setFormCategory] = useState('Water');
  const [formResolver, setFormResolver] = useState('');
  const [formRole, setFormRole] = useState('Technician');
  const [formPhone, setFormPhone] = useState('+91 9845012345');
  const [formEscalation, setFormEscalation] = useState('RWA President / Ward Councillor');
  const [formHours, setFormHours] = useState(24);

  useEffect(() => {
    if (isAuthenticated) {
      fetchRules();
    }
  }, [isAuthenticated, selectedCommunity]);

  const fetchRules = async () => {
    setIsLoadingRules(true);
    try {
      const commId = selectedCommunity?.id;
      const res = await api.get<RoutingRule[]>('/routing-rules', {
        params: commId ? { community_id: commId } : {}
      });
      setRules(res.data);
    } catch (e) {
      console.warn('Failed to fetch rules:', e);
    } finally {
      setIsLoadingRules(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const res = await api.post('/admin/login', { username, password });
      if (res.data.success) {
        localStorage.setItem('vaani_admin_token', res.data.token);
        localStorage.setItem('vaani_admin_user', res.data.name);
        setIsAuthenticated(true);
        setAdminUser(res.data.name);
      }
    } catch (err: any) {
      setLoginError(err.response?.data?.detail || 'Invalid login credentials');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('vaani_admin_token');
    localStorage.removeItem('vaani_admin_user');
    setIsAuthenticated(false);
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCommunity || !formResolver.trim()) return;

    try {
      await api.post('/routing-rules', {
        community_id: selectedCommunity.id,
        category: formCategory,
        assigned_resolver: formResolver,
        resolver_role: formRole,
        resolver_phone: formPhone,
        escalation_contact: formEscalation,
        escalation_hours: Number(formHours),
        is_active: true
      });
      setShowAddModal(false);
      setFormResolver('');
      fetchRules();
    } catch (err) {
      console.error('Error creating rule', err);
    }
  };

  const handleDeleteRule = async (id: number) => {
    if (!confirm('Are you sure you want to delete this routing rule?')) return;
    try {
      await api.delete(`/routing-rules/${id}`);
      fetchRules();
    } catch (err) {
      console.error(err);
    }
  };

  // ----------------------------------------------------
  // LOGIN SCREEN
  // ----------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="glass-panel p-8 rounded-3xl border border-slate-200 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto border border-blue-100 shadow-inner">
              <Lock size={26} />
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Community Admin Login</h2>
            <p className="text-xs text-slate-500">
              Access grievance routing trees, SLA escalation policies, and community resolver directories.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Username / Admin ID</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin or rwa"
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Secret Key / Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-600/30 transition-all cursor-pointer"
            >
              {isLoggingIn ? <RefreshCw size={14} className="animate-spin" /> : <ShieldCheck size={16} />}
              Authenticate & Open Admin Portal
            </button>
          </form>

          <div className="pt-2 text-center text-[11px] text-slate-400 border-t border-slate-100">
            Demo Credentials: <span className="font-mono text-slate-700 font-semibold">admin</span> / <span className="font-mono text-slate-700 font-semibold">admin123</span>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // ADMIN DASHBOARD & ROUTING MATRIX SCREEN
  // ----------------------------------------------------
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Top Admin Summary Bar */}
      <div className="glass-panel p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-100/70 border border-blue-200 rounded-2xl flex items-center justify-center text-blue-700">
            <Sliders size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Admin Routing & Governance Console</h2>
              <span className="text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                Authenticated
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Logged in as <strong className="text-slate-700">{adminUser}</strong> for <strong>{selectedCommunity?.name}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowShareModal(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Share2 size={15} /> Share Portal
          </button>
          {onOpenCreateCommunity && (
            <button
              onClick={onOpenCreateCommunity}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus size={15} /> Launch New Community
            </button>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus size={15} /> Add Routing Rule
          </button>
          <button
            onClick={handleLogout}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      </div>

      {/* Community Jurisdictions Management */}
      <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 border border-slate-200">
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mr-1">
            <Building2 size={14} className="text-blue-600" /> Active Jurisdiction:
          </span>
          {communities.map((c) => (
            <button
              key={c.id}
              onClick={() => onSelectCommunity?.(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCommunity?.id === c.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c.name} ({c.category})
            </button>
          ))}
        </div>
        {onOpenCreateCommunity && (
          <button
            onClick={onOpenCreateCommunity}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus size={14} /> New Community Desk
          </button>
        )}
      </div>

      {/* Analytics Counter Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-2xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Configured Rules</span>
          <span className="text-2xl font-black text-slate-900">{rules.length}</span>
          <span className="text-[10px] text-slate-500 block mt-1">Across 5 civic categories</span>
        </div>
        <div className="glass-panel p-4 rounded-2xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Live Grievances</span>
          <span className="text-2xl font-black text-blue-600">{grievances.length}</span>
          <span className="text-[10px] text-slate-500 block mt-1">Total ingested reports</span>
        </div>
        <div className="glass-panel p-4 rounded-2xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Average SLA Window</span>
          <span className="text-2xl font-black text-amber-600">18.4 hrs</span>
          <span className="text-[10px] text-slate-500 block mt-1">Escalation threshold</span>
        </div>
        <div className="glass-panel p-4 rounded-2xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Community Radius</span>
          <span className="text-2xl font-black text-emerald-600">{selectedCommunity?.radius_meters || 2000}m</span>
          <span className="text-[10px] text-slate-500 block mt-1">Geographic jurisdiction</span>
        </div>
      </div>

      {/* ================= ROUTING RULES TABLE ================= */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200">
        <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Automated Dispatch & Routing Rules</h3>
            <p className="text-xs text-slate-500">
              When a citizen speaks an issue, Vaani’s NLP routes the ticket directly according to these configured resolvers.
            </p>
          </div>
          <button 
            onClick={fetchRules}
            className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors"
            title="Refresh Rules"
          >
            <RefreshCw size={14} className={isLoadingRules ? 'animate-spin' : ''} />
          </button>
        </div>

        {rules.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No rules configured for this community yet. Click "Add Routing Rule" to configure.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/60 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Assigned On-Ground Resolver</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Escalation Connector</th>
                  <th className="py-3 px-4">Auto-Escalation SLA</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 font-bold px-2 py-0.5 rounded-md ${
                        rule.category === 'Water' ? 'bg-blue-100 text-blue-800' :
                        rule.category === 'Electrical' ? 'bg-red-100 text-red-800' :
                        rule.category === 'Sanitation' ? 'bg-amber-100 text-amber-800' :
                        rule.category === 'Roads' ? 'bg-orange-100 text-orange-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {rule.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{rule.assigned_resolver}</div>
                      <div className="text-[10px] text-slate-400">{rule.resolver_role}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {rule.resolver_phone}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">{rule.escalation_contact}</div>
                      <div className="text-[10px] text-slate-400">Escalates if unresolved</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        <Clock size={11} className="text-slate-400" />
                        {rule.escalation_hours} Hours
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleDeleteRule(rule.id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Rule"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= LIVE GRIEVANCE ROUTING AUDIT ================= */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-200 space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Active Ingested Grievance Routing Audit</h3>
          <p className="text-xs text-slate-500">
            Real-time trace showing how incoming citizen voice notes are automatically assigned to resolvers and escalation contacts.
          </p>
        </div>

        <div className="space-y-2.5">
          {grievances.slice(0, 5).map((g) => (
            <div key={g.id} className="p-3 bg-white rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex-1 min-w-[240px]">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                    #{g.id}
                  </span>
                  <span className="font-semibold text-slate-900">{g.category}</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                    g.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {g.status}
                  </span>
                </div>
                <p className="text-slate-600 text-xs line-clamp-1 italic">"{g.content}"</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">ASSIGNED RESOLVER</span>
                  <span className="font-semibold text-slate-800 text-[11px]">{g.assigned_resolver || 'Maintenance Team'}</span>
                </div>
                <ArrowRight size={14} className="text-slate-300" />
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">ESCALATION AUTHORITY</span>
                  <span className="font-semibold text-slate-800 text-[11px]">{g.escalation_contact || 'Ward Secretariat'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================= ADD ROUTING RULE MODAL ================= */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Configure Routing Rule</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleCreateRule} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Issue Category</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Roads">Roads & Potholes</option>
                  <option value="Waste">Waste & Sanitation</option>
                  <option value="Water">Water Supply & Sewerage</option>
                  <option value="Streetlights">Streetlights & Lighting</option>
                  <option value="Footpath">Footpath & Sidewalks</option>
                  <option value="Stray Animals">Stray Dogs & Animal Control</option>
                  <option value="Safety">Safety & Security</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Resolver Name / Agency</label>
                <input
                  type="text"
                  value={formResolver}
                  onChange={(e) => setFormResolver(e.target.value)}
                  placeholder="e.g. Ramesh Kumar (Plumber) / Jal Board Crew"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Resolver Role</label>
                  <input
                    type="text"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                    placeholder="e.g. Technician / Contractor"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Escalation Connector (Higher Authority)</label>
                <input
                  type="text"
                  value={formEscalation}
                  onChange={(e) => setFormEscalation(e.target.value)}
                  placeholder="e.g. RWA President / Ward Councillor Office"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Auto-Escalation SLA (Hours)</label>
                <input
                  type="number"
                  value={formHours}
                  onChange={(e) => setFormHours(Number(e.target.value))}
                  min={1}
                  max={72}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-sm cursor-pointer"
                >
                  Save Routing Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHARE COMMUNITY PORTAL MODAL */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Share Community Portal</h3>
              <button onClick={() => setShowShareModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Residents of <strong className="text-slate-700">{selectedCommunity?.name}</strong> can scan this QR code or open the link below to report issues by voice.
            </p>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 inline-block mx-auto">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(window.location.origin)}`}
                alt="Community Portal QR Code"
                className="w-40 h-40 mx-auto rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2 bg-slate-100 p-2 rounded-xl border border-slate-200">
              <input
                type="text"
                readOnly
                value={window.location.origin}
                className="flex-1 bg-transparent text-xs font-mono text-slate-700 outline-none truncate"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.origin);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-700 cursor-pointer"
              >
                {copiedLink ? <Check size={13} /> : <Copy size={13} />}
                {copiedLink ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
