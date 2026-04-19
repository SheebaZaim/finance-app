'use client';

import { useState } from 'react';
import { Send, Loader2, Bot, User, Copy, Download, Printer, Save } from 'lucide-react';
import { generatePDF, downloadPDF, printPDF } from '@/lib/pdfGenerator';
import { exportToCSV, exportToExcel, exportToJSON } from '@/lib/exportUtils';
import { ChatMessage } from '@/types';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSend: (message: string) => void;
}

export default function ChatInterface({ messages, isLoading, onSend }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [activeMessage, setActiveMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSend(input.trim());
      setInput('');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleExportPDF = (message: ChatMessage) => {
    const headers = ['Detail', 'Value'];
    const rows = message.content.split('\n').filter(Boolean).map(line => {
      const parts = line.split(':');
      return [parts[0]?.trim() || '', parts.slice(1).join(':').trim() || ''];
    });

    const summary = [
      { label: 'Module', value: 'Payroll Processing' },
      { label: 'Generated', value: message.timestamp },
    ];

    const doc = generatePDF('PayrollOS Report', headers, rows, summary);
    downloadPDF(doc, 'payroll_report');
  };

  const handlePrint = (message: ChatMessage) => {
    const headers = ['Detail', 'Value'];
    const rows = message.content.split('\n').filter(Boolean).map(line => {
      const parts = line.split(':');
      return [parts[0]?.trim() || '', parts.slice(1).join(':').trim() || ''];
    });

    const summary = [
      { label: 'Module', value: 'Payroll Processing' },
      { label: 'Generated', value: message.timestamp },
    ];

    const doc = generatePDF('PayrollOS Report', headers, rows, summary);
    printPDF(doc);
  };

  const handleExportCSV = (message: ChatMessage) => {
    const lines = message.content.split('\n').filter(Boolean);
    const data = lines.map(line => ({ content: line }));
    exportToCSV(data, 'payroll_report');
  };

  const handleExportJSON = (message: ChatMessage) => {
    exportToJSON({ message: message.content, timestamp: message.timestamp }, 'payroll_report');
  };

  const quickActions = [
    'Process timesheets',
    'Run payroll',
    'Log invoice',
    'Reconcile accounts',
    'Generate report',
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full p-6 mb-4">
              <Bot className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Welcome to PayrollOS</h2>
            <p className="text-gray-600 max-w-md mb-6">
              Upload your Excel/CSV file above and ask me to process timesheets, run payroll,
              manage invoices, or generate reports.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {quickActions.map(action => (
                <button
                  key={action}
                  onClick={() => onSend(action)}
                  className="px-4 py-2 bg-white border border-gray-200 rounded-full text-sm font-medium text-gray-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-all"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] md:max-w-[75%] rounded-2xl ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-md'
                  : 'bg-white border border-gray-200 text-gray-900 rounded-bl-md shadow-sm'
              }`}
            >
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  {msg.role === 'assistant' ? (
                    <Bot className="w-4 h-4 text-blue-600" />
                  ) : (
                    <User className="w-4 h-4 text-blue-200" />
                  )}
                  <span className={`text-xs font-medium ${msg.role === 'user' ? 'text-blue-200' : 'text-gray-500'}`}>
                    {msg.role === 'assistant' ? 'PayrollOS' : 'You'} • {msg.timestamp}
                  </span>
                </div>

                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {msg.content}
                </div>

                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => copyToClipboard(msg.content)}
                      className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
                      title="Copy"
                    >
                      <Copy className="w-4 h-4 text-gray-500" />
                    </button>
                    <button
                      onClick={() => handleExportPDF(msg)}
                      className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4 text-gray-500" />
                    </button>
                    <button
                      onClick={() => handlePrint(msg)}
                      className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
                      title="Print"
                    >
                      <Printer className="w-4 h-4 text-gray-500" />
                    </button>
                    <button
                      onClick={() => handleExportCSV(msg)}
                      className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
                      title="Export CSV"
                    >
                      <Save className="w-4 h-4 text-gray-500" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md shadow-sm p-4">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                <span className="text-sm text-gray-600">Processing...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t border-gray-200 p-4 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a command or ask a question..."
            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
