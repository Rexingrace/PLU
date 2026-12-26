import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  Trash2,
  X,
  Search,
  CheckCheck,
  Plus,
  Tag,
  Clock,
  User,
  Shield,
  AlertCircle,
  CornerDownLeft,
} from 'lucide-react';
import { useCommunication } from '../../context/CommunicationContext';
import { useAuth } from '../../context/AuthContext';
import { Message } from '../../types';

export const MessagesModal: React.FC = () => {
  const {
    messages,
    isMessagesModalOpen,
    setIsMessagesModalOpen,
    selectedMessageId,
    setSelectedMessageId,
    markMessageRead,
    markMessageUnread,
    markAllMessagesRead,
    sendMessage,
    deleteMessage,
  } = useCommunication();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'urgent'>('all');
  const [isComposing, setIsComposing] = useState(false);

  // New message form state
  const [newRecipient, setNewRecipient] = useState('Hon. Secretary General');
  const [newSubject, setNewSubject] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newPriority, setNewPriority] = useState<'normal' | 'urgent'>('normal');

  // Reply form state
  const [replyText, setReplyText] = useState('');

  // Close with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMessagesModalOpen) {
        setIsMessagesModalOpen(false);
      }
    };
    if (isMessagesModalOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMessagesModalOpen, setIsMessagesModalOpen]);

  if (!isMessagesModalOpen) return null;

  // Active message resolution
  const activeMessage: Message | undefined =
    messages.find((m) => m.id === selectedMessageId) || messages[0];

  const filteredMessages = messages.filter((m) => {
    const matchesSearch =
      m.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.senderName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.body.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filter === 'unread') return !m.read;
    if (filter === 'urgent') return m.priority === 'urgent';
    return true;
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newBody.trim()) return;

    sendMessage({
      senderId: user?.id || 'USER-001',
      senderName: user?.name || 'Administrator',
      senderRole: user?.role || 'Admin',
      recipientId: 'RECIPIENT-01',
      recipientName: newRecipient,
      subject: newSubject,
      body: newBody,
      priority: newPriority,
      tags: ['Internal Dispatch'],
    });

    setNewSubject('');
    setNewBody('');
    setIsComposing(false);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeMessage) return;

    sendMessage({
      senderId: user?.id || 'USER-001',
      senderName: user?.name || 'Administrator',
      senderRole: user?.role || 'Admin',
      recipientId: activeMessage.senderId,
      recipientName: activeMessage.senderName,
      subject: `Re: ${activeMessage.subject}`,
      body: replyText,
      priority: 'normal',
      tags: ['Reply'],
    });

    setReplyText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in">
      <div
        className="w-full max-w-5xl h-[88vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200"
        role="dialog"
        aria-modal="true"
        aria-label="Messages Center"
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-900/50 text-amber-400 border border-blue-700">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <span>Cadre Communication & Dispatch Center</span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-slate-950 rounded-full">
                  Official
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Authoritative ground cadre notifications and internal secretariat directives
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsComposing(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Compose</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMessagesModalOpen(false)}
              aria-label="Close messages"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Split View */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Left Column: Message List */}
          <div className="w-full md:w-80 lg:w-96 border-r border-slate-800 flex flex-col bg-slate-900/70">
            {/* Search and filters */}
            <div className="p-3 border-b border-slate-800 space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search dispatches..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className={`px-2 py-0.5 rounded font-medium ${
                      filter === 'all' ? 'bg-blue-900 text-amber-300' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All ({messages.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('unread')}
                    className={`px-2 py-0.5 rounded font-medium ${
                      filter === 'unread' ? 'bg-blue-900 text-amber-300' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Unread ({messages.filter((m) => !m.read).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('urgent')}
                    className={`px-2 py-0.5 rounded font-medium ${
                      filter === 'urgent' ? 'bg-blue-900 text-amber-300' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Urgent
                  </button>
                </div>

                <button
                  type="button"
                  onClick={markAllMessagesRead}
                  title="Mark all as read"
                  className="text-slate-400 hover:text-emerald-400 p-1"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80">
              {filteredMessages.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs px-4">
                  No messages matching search.
                </div>
              ) : (
                filteredMessages.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() => {
                      setSelectedMessageId(msg.id);
                      // User reads when clicking
                      markMessageRead(msg.id);
                    }}
                    className={`p-3.5 text-xs transition cursor-pointer select-none ${
                      activeMessage?.id === msg.id
                        ? 'bg-blue-950/70 border-l-4 border-amber-400'
                        : msg.read
                        ? 'bg-transparent hover:bg-slate-800/50'
                        : 'bg-slate-800/60 hover:bg-slate-800 font-semibold'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-bold text-white truncate">{msg.senderName}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{msg.createdAt}</span>
                    </div>

                    <p
                      className={`text-xs truncate ${
                        msg.read ? 'text-slate-300' : 'text-amber-300 font-bold'
                      }`}
                    >
                      {msg.subject}
                    </p>

                    <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                      {msg.body}
                    </p>

                    <div className="flex items-center gap-1.5 mt-2">
                      {msg.priority === 'urgent' && (
                        <span className="px-1.5 py-0.2 text-[9px] font-black bg-red-950 text-red-400 border border-red-800 rounded">
                          URGENT
                        </span>
                      )}
                      {msg.tags?.map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.2 text-[9px] bg-slate-800 text-slate-400 rounded"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Active Message Details */}
          <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
            {activeMessage ? (
              <div className="flex-1 flex flex-col min-h-0">
                {/* Active Message Top Toolbar */}
                <div className="p-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-900 border border-blue-700 flex items-center justify-center font-bold text-amber-400 text-sm">
                      {activeMessage.senderName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{activeMessage.senderName}</span>
                        <span className="px-2 py-0.5 text-[10px] bg-blue-950 text-blue-300 border border-blue-800 rounded">
                          {activeMessage.senderRole}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        To: {activeMessage.recipientName} • {activeMessage.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (activeMessage.read) {
                          markMessageUnread(activeMessage.id);
                        } else {
                          markMessageRead(activeMessage.id);
                        }
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                    >
                      {activeMessage.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMessage(activeMessage.id)}
                      className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                      title="Delete dispatch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Message Body */}
                <div className="flex-1 p-6 overflow-y-auto space-y-4">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-extrabold text-white">{activeMessage.subject}</h3>
                    {activeMessage.priority === 'urgent' && (
                      <span className="px-2 py-0.5 text-xs font-black bg-red-950 text-red-400 border border-red-800 rounded">
                        URGENT ACTION
                      </span>
                    )}
                  </div>

                  <div className="text-sm text-slate-200 whitespace-pre-line leading-relaxed font-sans bg-slate-950/40 p-5 rounded-xl border border-slate-800">
                    {activeMessage.body}
                  </div>
                </div>

                {/* Reply Box */}
                <div className="p-4 bg-slate-950 border-t border-slate-800">
                  <form onSubmit={handleSendReply} className="flex gap-2">
                    <input
                      type="text"
                      placeholder={`Reply to ${activeMessage.senderName}...`}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="flex-1 px-4 py-2 text-xs bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={!replyText.trim()}
                      className="flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
                Select a message to read dispatch details.
              </div>
            )}
          </div>
        </div>

        {/* Compose Sub-Modal */}
        {isComposing && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-amber-400" />
                  <span>New Cadre Dispatch</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsComposing(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSendMessage} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Recipient Officer</label>
                  <select
                    value={newRecipient}
                    onChange={(e) => setNewRecipient(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="Hon. Secretary General">Hon. Secretary General (National Secretariat)</option>
                    <option value="Mary Wanjiru (Mobilizer)">Mary Wanjiru (Mobilizer - Kampala)</option>
                    <option value="Peter Otieno (Coordinator)">Peter Otieno (Coordinator - Eastern)</option>
                    <option value="Dr. Geoffrey Kiwanuka (Diaspora)">Dr. Geoffrey Kiwanuka (UK Chapter)</option>
                    <option value="National Cadre Secretariat">National Cadre Secretariat (Broadcast)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter dispatch subject..."
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="priority"
                      checked={newPriority === 'normal'}
                      onChange={() => setNewPriority('normal')}
                      className="accent-amber-400"
                    />
                    <span>Normal Priority</span>
                  </label>
                  <label className="flex items-center gap-2 text-red-400 cursor-pointer">
                    <input
                      type="radio"
                      name="priority"
                      checked={newPriority === 'urgent'}
                      onChange={() => setNewPriority('urgent')}
                      className="accent-red-500"
                    />
                    <span>Urgent Action</span>
                  </label>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Message Body</label>
                  <textarea
                    rows={6}
                    required
                    placeholder="Draft official dispatch, guidance, or mobilization directive..."
                    value={newBody}
                    onChange={(e) => setNewBody(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400 resize-none font-sans"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsComposing(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-md"
                  >
                    Dispatch Message
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
