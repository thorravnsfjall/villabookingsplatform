import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { InstagramUser, InstagramConversation, ConversationChannel } from '../../lib/types';
import { MessageCircle, Users, Settings, Zap, ExternalLink, Instagram, Phone, X } from 'lucide-react';
import GhlSettingsPanel from './GhlSettingsPanel';

const CHANNEL_CONFIG: Record<ConversationChannel, { label: string; color: string; bg: string; dot: string }> = {
  instagram: { label: 'Instagram', color: 'text-pink-700', bg: 'bg-pink-50', dot: 'bg-pink-500' },
  whatsapp: { label: 'WhatsApp', color: 'text-emerald-700', bg: 'bg-emerald-50', dot: 'bg-emerald-500' },
  sms: { label: 'SMS', color: 'text-blue-700', bg: 'bg-blue-50', dot: 'bg-blue-500' },
  email: { label: 'Email', color: 'text-amber-700', bg: 'bg-amber-50', dot: 'bg-amber-500' },
  other: { label: 'Other', color: 'text-sand-600', bg: 'bg-sand-100', dot: 'bg-sand-400' },
};

function ChannelBadge({ channel }: { channel: ConversationChannel }) {
  const cfg = CHANNEL_CONFIG[channel] || CHANNEL_CONFIG.other;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${cfg.bg} ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export default function InstagramView() {
  const [users, setUsers] = useState<InstagramUser[]>([]);
  const [conversations, setConversations] = useState<InstagramConversation[]>([]);
  const [selectedUser, setSelectedUser] = useState<InstagramUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [filterChannel, setFilterChannel] = useState<ConversationChannel | 'all'>('all');
  const [ghlInboxUrl, setGhlInboxUrl] = useState('');

  useEffect(() => {
    fetchUsers();
    fetchGhlInboxUrl();
  }, []);

  async function fetchGhlInboxUrl() {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    try {
      const res = await fetch(`${supabaseUrl}/functions/v1/ghl-settings`, {
        headers: { Authorization: `Bearer ${supabaseKey}` },
      });
      const json = await res.json();
      if (json.data?.ghl_inbox_url) setGhlInboxUrl(json.data.ghl_inbox_url);
    } catch {
      // silent
    }
  }

  async function fetchUsers() {
    try {
      setLoading(true);
      const { data } = await supabase
        .from('instagram_users')
        .select('*')
        .order('last_message_date', { ascending: false });
      setUsers(data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchConversations(userId: string) {
    try {
      const { data } = await supabase
        .from('instagram_conversations')
        .select('*')
        .eq('instagram_user_id', userId)
        .order('created_at', { ascending: true });
      setConversations(data || []);
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  }

  function handleSelectUser(user: InstagramUser) {
    setSelectedUser(user);
    fetchConversations(user.instagram_user_id);
  }

  const filteredUsers = filterChannel === 'all'
    ? users
    : users.filter(u => (u.channel || 'instagram') === filterChannel);

  const igCount = users.filter(u => (u.channel || 'instagram') === 'instagram').length;
  const waCount = users.filter(u => u.channel === 'whatsapp').length;
  const convertedCount = users.filter(u => u.booking_converted).length;
  const conversionRate = users.length > 0 ? ((convertedCount / users.length) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-sand-900">Conversations</h1>
          <p className="text-sand-500 text-sm mt-1">GoHighLevel — Instagram DM &amp; WhatsApp</p>
        </div>
        <div className="flex items-center gap-2">
          {ghlInboxUrl && (
            <a
              href={ghlInboxUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-sand-200 bg-white text-sand-700 text-sm font-medium hover:bg-sand-50 transition-colors"
            >
              <ExternalLink size={14} />
              Open GHL
            </a>
          )}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-2.5 rounded-xl border transition-colors ${showSettings ? 'bg-sand-800 border-sand-800 text-white' : 'bg-white border-sand-200 text-sand-600 hover:bg-sand-50'}`}
            title="GHL Settings"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="bg-white rounded-2xl border border-sand-200 p-6">
          <GhlSettingsPanel />
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-sand-200 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sand-500 text-xs font-medium">Total Contacts</p>
              <p className="text-3xl font-bold text-sand-900 mt-1">{users.length}</p>
            </div>
            <Users size={22} className="text-sand-300" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-sand-200 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sand-500 text-xs font-medium">Instagram</p>
              <p className="text-3xl font-bold text-pink-600 mt-1">{igCount}</p>
            </div>
            <Instagram size={22} className="text-pink-200" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-sand-200 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sand-500 text-xs font-medium">WhatsApp</p>
              <p className="text-3xl font-bold text-emerald-600 mt-1">{waCount}</p>
            </div>
            <Phone size={22} className="text-emerald-200" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-sand-200 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sand-500 text-xs font-medium">Conversion</p>
              <p className="text-3xl font-bold text-sand-900 mt-1">{conversionRate}%</p>
            </div>
            <Zap size={22} className="text-sand-300" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {(['all', 'instagram', 'whatsapp', 'sms'] as const).map(ch => (
          <button
            key={ch}
            onClick={() => setFilterChannel(ch)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filterChannel === ch
                ? 'bg-sand-800 text-white'
                : 'bg-white border border-sand-200 text-sand-600 hover:bg-sand-50'
            }`}
          >
            {ch === 'all' ? 'All Channels' : CHANNEL_CONFIG[ch].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-sand-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-sand-100">
            <h2 className="font-semibold text-sand-900 text-sm">
              {filterChannel === 'all' ? 'All Conversations' : CHANNEL_CONFIG[filterChannel].label}
              <span className="ml-2 text-sand-400 font-normal">{filteredUsers.length}</span>
            </h2>
          </div>
          <div className="max-h-[520px] overflow-y-auto divide-y divide-sand-50">
            {loading ? (
              <div className="p-6 text-center text-sand-400 text-sm">Loading...</div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <MessageCircle size={28} className="text-sand-200 mx-auto" />
                <p className="text-sand-400 text-sm">No conversations yet</p>
                <p className="text-sand-300 text-xs">Configure GHL to start receiving messages</p>
              </div>
            ) : (
              filteredUsers.map(user => {
                const ch = (user.channel || 'instagram') as ConversationChannel;
                const cfg = CHANNEL_CONFIG[ch] || CHANNEL_CONFIG.other;
                return (
                  <button
                    key={user.id}
                    onClick={() => handleSelectUser(user)}
                    className={`w-full text-left px-5 py-4 hover:bg-sand-50 transition-colors ${
                      selectedUser?.id === user.id ? 'bg-sand-50 border-l-2 border-l-sand-700' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sand-900 text-sm truncate">
                          {user.display_name || user.instagram_username || user.instagram_user_id}
                        </p>
                        {user.phone && (
                          <p className="text-xs text-sand-400 mt-0.5 truncate">{user.phone}</p>
                        )}
                        <p className="text-xs text-sand-400 mt-0.5">
                          {new Date(user.last_message_date).toLocaleDateString()} &middot; {user.conversation_count} msgs
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                        {user.booking_converted && (
                          <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-semibold rounded">
                            Booked
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-sand-200 overflow-hidden flex flex-col">
          {selectedUser ? (
            <>
              <div className="px-5 py-4 border-b border-sand-100 flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold text-sand-900 truncate">
                      {selectedUser.display_name || selectedUser.instagram_username || selectedUser.instagram_user_id}
                    </h2>
                    <ChannelBadge channel={(selectedUser.channel || 'instagram') as ConversationChannel} />
                    {selectedUser.booking_converted && (
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full">Converted</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-sand-400 flex-wrap">
                    {selectedUser.phone && <span>{selectedUser.phone}</span>}
                    <span>{conversations.length} messages</span>
                    <span>First contact {new Date(selectedUser.first_message_date).toLocaleDateString()}</span>
                    {selectedUser.ghl_contact_id && (
                      <span className="font-mono text-sand-300">GHL: {selectedUser.ghl_contact_id.slice(0, 8)}…</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {ghlInboxUrl && selectedUser.ghl_contact_id && (
                    <a
                      href={`${ghlInboxUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sand-200 text-sand-600 text-xs font-medium hover:bg-sand-50 transition-colors"
                    >
                      <ExternalLink size={12} />
                      Reply in GHL
                    </a>
                  )}
                  <button
                    onClick={() => { setSelectedUser(null); setConversations([]); }}
                    className="w-7 h-7 flex items-center justify-center rounded-lg text-sand-400 hover:bg-sand-100 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[400px]">
                {conversations.length === 0 ? (
                  <p className="text-center text-sand-400 text-sm py-8">No messages in this thread</p>
                ) : (
                  conversations.map(conv => {
                    const ch = (conv.channel || 'instagram') as ConversationChannel;
                    const cfg = CHANNEL_CONFIG[ch] || CHANNEL_CONFIG.other;
                    return (
                      <div
                        key={conv.id}
                        className={`flex ${conv.message_type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-sm space-y-1 ${conv.message_type === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                          <div
                            className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                              conv.message_type === 'user'
                                ? 'bg-sand-800 text-white rounded-br-sm'
                                : 'bg-sand-100 text-sand-900 rounded-bl-sm'
                            }`}
                          >
                            {conv.content}
                          </div>
                          <div className={`flex items-center gap-1.5 ${conv.message_type === 'user' ? 'flex-row-reverse' : ''}`}>
                            <span className="text-[10px] text-sand-400">
                              {new Date(conv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className={`text-[10px] font-medium ${cfg.color}`}>{cfg.label}</span>
                            {conv.intent && (
                              <span className="text-[10px] text-sand-300 italic">{conv.intent.replace(/_/g, ' ')}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-sand-100 px-5 py-4">
                <div className="flex items-center gap-2 p-3 bg-sand-50 rounded-xl border border-sand-200">
                  <ExternalLink size={14} className="text-sand-400 shrink-0" />
                  <p className="text-xs text-sand-500">
                    Replies are managed in GoHighLevel.{' '}
                    {ghlInboxUrl ? (
                      <a href={ghlInboxUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-sand-700 hover:underline">
                        Open Conversations Inbox
                      </a>
                    ) : (
                      <span>Configure the GHL Inbox URL in settings to enable quick access.</span>
                    )}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-8 py-16 gap-4">
              <div className="w-14 h-14 rounded-2xl bg-sand-100 flex items-center justify-center">
                <MessageCircle size={24} className="text-sand-400" />
              </div>
              <div>
                <p className="text-sand-700 font-medium">Select a conversation</p>
                <p className="text-sand-400 text-sm mt-1">
                  Choose a contact from the list to view their message history
                </p>
              </div>
              {ghlInboxUrl && (
                <a
                  href={ghlInboxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-sand-200 text-sand-600 text-sm font-medium hover:bg-sand-50 transition-colors"
                >
                  <ExternalLink size={14} />
                  Open GHL to send messages
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-sand-200 p-5 space-y-3">
        <h3 className="font-semibold text-sand-900 text-sm">GHL Setup Checklist</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-sand-600">
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-sand-100 text-sand-500 text-xs flex items-center justify-center font-bold shrink-0 mt-0.5">1</span>
            <span>Connect Instagram Business account in GHL Settings &gt; Integrations</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-sand-100 text-sand-500 text-xs flex items-center justify-center font-bold shrink-0 mt-0.5">2</span>
            <span>Connect WhatsApp Business in GHL Settings &gt; Phone Numbers</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-sand-100 text-sand-500 text-xs flex items-center justify-center font-bold shrink-0 mt-0.5">3</span>
            <span>Add the Webhook URL above in GHL Settings &gt; Integrations &gt; Webhooks</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-sand-100 text-sand-500 text-xs flex items-center justify-center font-bold shrink-0 mt-0.5">4</span>
            <span>Enable events: InboundMessage, OutboundMessage, ContactCreate in the GHL webhook config</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-sand-100 text-sand-500 text-xs flex items-center justify-center font-bold shrink-0 mt-0.5">5</span>
            <span>(Optional) Add GHL Conversation AI workflow for automated replies</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-sand-100 text-sand-500 text-xs flex items-center justify-center font-bold shrink-0 mt-0.5">6</span>
            <span>Enter your Location ID, API Key and Inbox URL in settings above</span>
          </div>
        </div>
      </div>
    </div>
  );
}
