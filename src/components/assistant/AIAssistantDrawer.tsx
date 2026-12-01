import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import { ApiService } from '../../services/api';
import {
  Sparkles,
  Send,
  X,
  Bot,
  User,
  Wand2,
  Film,
  Camera,
  Music,
  Lightbulb
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

export const AIAssistantDrawer: React.FC = () => {
  const { isAssistantOpen, setIsAssistantOpen, activeProject, showToast } = useStudio();

  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      sender: 'ai',
      text: `Hello Director! I'm your CinePulse AI Creative Assistant. I'm actively analyzing "${activeProject?.title || 'your video project'}" with ${activeProject?.settings.defaultStyle || 'cinematic'} parameters. How can I help enhance your scenes, prompts, or voiceovers today?`,
      timestamp: 'Just now'
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  if (!isAssistantOpen) return null;

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const reply = await ApiService.askAssistant(textToSend, {
        projectTitle: activeProject?.title,
        style: activeProject?.settings.defaultStyle,
        duration: activeProject?.duration
      });

      const aiMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        sender: 'ai',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (e) {
      showToast('Assistant temporarily unavailable', 'error');
    } finally {
      setIsTyping(false);
    }
  };

  const QUICK_PROMPTS = [
    'How can I improve my camera motion prompt?',
    'Suggest a 3-scene story arc for this genre',
    'Recommend background music and voice style',
    'Write a hook for a viral social teaser'
  ];

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full sm:w-96 bg-studio-900/95 light:bg-white border-l border-white/10 light:border-slate-300 shadow-2xl flex flex-col backdrop-blur-xl animate-fade-in select-none">
      {/* Drawer Header */}
      <div className="h-14 px-4 border-b border-white/10 light:border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-violet to-brand-cyan flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white light:text-slate-900">
              AI Creative Director
            </h3>
            <span className="text-[10px] text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Project Context Linked</span>
            </span>
          </div>
        </div>

        <button
          onClick={() => setIsAssistantOpen(false)}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'ai' && (
              <div className="w-6 h-6 rounded-full bg-brand-violet/20 text-brand-violet flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5" />
              </div>
            )}

            <div
              className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-brand-600 text-white rounded-br-none'
                  : 'bg-studio-850 light:bg-slate-100 text-slate-200 light:text-slate-800 rounded-bl-none border border-white/5 light:border-slate-200 whitespace-pre-wrap'
              }`}
            >
              {msg.text}
              <div
                className={`text-[9px] mt-1 text-right font-mono ${
                  msg.sender === 'user' ? 'text-brand-200' : 'text-slate-500'
                }`}
              >
                {msg.timestamp}
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 text-slate-400 text-xs pl-8">
            <span className="w-2 h-2 rounded-full bg-brand-violet animate-bounce" />
            <span className="w-2 h-2 rounded-full bg-brand-cyan animate-bounce delay-100" />
            <span className="w-2 h-2 rounded-full bg-brand-violet animate-bounce delay-200" />
            <span className="text-[10px]">Director is thinking...</span>
          </div>
        )}
      </div>

      {/* Quick Suggestion Chips */}
      <div className="p-2 border-t border-white/5 light:border-slate-200 overflow-x-auto flex gap-1.5 text-[10px]">
        {QUICK_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(prompt)}
            className="px-2.5 py-1 rounded-full bg-studio-800 light:bg-slate-100 hover:bg-brand-500/20 text-slate-300 light:text-slate-700 whitespace-nowrap border border-white/5"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Box */}
      <div className="p-3 border-t border-white/10 light:border-slate-200 bg-studio-950/60 light:bg-slate-50">
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Ask AI Director about prompts, scripts, camera angles..."
            value={inputMessage}
            onChange={e => setInputMessage(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl bg-studio-850 light:bg-white border border-white/10 text-xs text-white light:text-slate-900 focus:outline-none focus:border-brand-500"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || isTyping}
            className="p-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white disabled:opacity-40 transition-colors shrink-0 shadow-md shadow-brand-600/20"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
