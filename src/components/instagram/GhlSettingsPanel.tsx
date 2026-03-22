import { useState, useEffect } from 'react';
import { Settings, Save, ExternalLink, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { GhlSettings } from '../../lib/types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export default function GhlSettingsPanel() {
  const [settings, setSettings] = useState<GhlSettings | null>(null);
  const [form, setForm] = useState({
    api_key: '',
    location_id: '',
    webhook_secret: '',
    enable_instagram: true,
    enable_whatsapp: true,
    ghl_inbox_url: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/ghl-settings`, {
        headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      });
      const json = await res.json();
      if (json.data) {
        setSettings(json.data);
        setForm({
          api_key: json.data.api_key || '',
          location_id: json.data.location_id || '',
          webhook_secret: json.data.webhook_secret || '',
          enable_instagram: json.data.enable_instagram ?? true,
          enable_whatsapp: json.data.enable_whatsapp ?? true,
          ghl_inbox_url: json.data.ghl_inbox_url || '',
        });
      }
    } catch {
      setError('Failed to load settings');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/ghl-settings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setSettings(json.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  const webhookUrl = `${SUPABASE_URL}/functions/v1/ghl-webhook`;

  if (loading) {
    return <div className="text-sm text-sand-400 py-4 text-center">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
          <Settings size={18} className="text-emerald-600" />
        </div>
        <div>
          <h3 className="font-semibold text-sand-900">GoHighLevel Configuration</h3>
          <p className="text-xs text-sand-500">Connect your GHL sub-account to sync conversations</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm">
          <AlertCircle size={15} />
          {error}
        </div>
      )}

      {saved && (
        <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-sm">
          <CheckCircle size={15} />
          Settings saved successfully
        </div>
      )}

      <div className="grid gap-4">
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">GHL Location ID</label>
          <input
            type="text"
            placeholder="e.g. ABC123xyz..."
            value={form.location_id}
            onChange={e => setForm(f => ({ ...f, location_id: e.target.value }))}
            className="w-full px-4 py-2.5 border border-sand-200 rounded-xl text-sm text-sand-900 placeholder-sand-400 focus:outline-none focus:ring-2 focus:ring-sand-300 bg-white"
          />
          <p className="text-xs text-sand-400 mt-1">Found in GHL Settings &gt; Business Profile</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">GHL Private API Key</label>
          <div className="relative">
            <input
              type={showApiKey ? 'text' : 'password'}
              placeholder="eyJhbGci..."
              value={form.api_key}
              onChange={e => setForm(f => ({ ...f, api_key: e.target.value }))}
              className="w-full px-4 py-2.5 pr-10 border border-sand-200 rounded-xl text-sm text-sand-900 placeholder-sand-400 focus:outline-none focus:ring-2 focus:ring-sand-300 bg-white font-mono"
            />
            <button
              type="button"
              onClick={() => setShowApiKey(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-400 hover:text-sand-600"
            >
              {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <p className="text-xs text-sand-400 mt-1">Found in GHL Settings &gt; API Keys &gt; Private Integrations</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">Webhook Secret (optional)</label>
          <div className="relative">
            <input
              type={showSecret ? 'text' : 'password'}
              placeholder="Used to verify GHL webhook payloads"
              value={form.webhook_secret}
              onChange={e => setForm(f => ({ ...f, webhook_secret: e.target.value }))}
              className="w-full px-4 py-2.5 pr-10 border border-sand-200 rounded-xl text-sm text-sand-900 placeholder-sand-400 focus:outline-none focus:ring-2 focus:ring-sand-300 bg-white font-mono"
            />
            <button
              type="button"
              onClick={() => setShowSecret(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-400 hover:text-sand-600"
            >
              {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">GHL Conversations Inbox URL</label>
          <input
            type="url"
            placeholder="https://app.gohighlevel.com/..."
            value={form.ghl_inbox_url}
            onChange={e => setForm(f => ({ ...f, ghl_inbox_url: e.target.value }))}
            className="w-full px-4 py-2.5 border border-sand-200 rounded-xl text-sm text-sand-900 placeholder-sand-400 focus:outline-none focus:ring-2 focus:ring-sand-300 bg-white"
          />
          <p className="text-xs text-sand-400 mt-1">Staff will be linked here to reply to messages</p>
        </div>

        <div className="flex gap-6 pt-1">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <div
              onClick={() => setForm(f => ({ ...f, enable_instagram: !f.enable_instagram }))}
              className={`w-10 h-5 rounded-full transition-colors relative ${form.enable_instagram ? 'bg-sand-800' : 'bg-sand-200'}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.enable_instagram ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-sand-700">Instagram DMs</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <div
              onClick={() => setForm(f => ({ ...f, enable_whatsapp: !f.enable_whatsapp }))}
              className={`w-10 h-5 rounded-full transition-colors relative ${form.enable_whatsapp ? 'bg-sand-800' : 'bg-sand-200'}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.enable_whatsapp ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-sand-700">WhatsApp</span>
          </label>
        </div>
      </div>

      <div className="pt-2 border-t border-sand-100 space-y-3">
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">GHL Outbound Webhook URL</label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={webhookUrl}
              className="flex-1 px-4 py-2.5 bg-sand-50 border border-sand-200 rounded-xl text-sm text-sand-600 font-mono"
            />
            <button
              onClick={() => navigator.clipboard.writeText(webhookUrl)}
              className="px-3 py-2.5 bg-sand-100 hover:bg-sand-200 text-sand-700 rounded-xl text-xs font-medium transition-colors whitespace-nowrap"
            >
              Copy
            </button>
          </div>
          <p className="text-xs text-sand-400 mt-1">
            In GHL: Settings &gt; Integrations &gt; Webhooks &gt; Add webhook with events: InboundMessage, OutboundMessage, ContactCreate
          </p>
        </div>

        {settings?.ghl_inbox_url && (
          <a
            href={settings.ghl_inbox_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-emerald-700 font-medium hover:text-emerald-800"
          >
            <ExternalLink size={14} />
            Open GHL Conversations Inbox
          </a>
        )}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full flex items-center justify-center gap-2 py-3 bg-sand-800 hover:bg-sand-900 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
      >
        <Save size={15} />
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </div>
  );
}
