'use client';

import { useState, createContext, useContext, ReactNode } from 'react';

export const CURRENCIES = {
  PKR: { symbol: '₨', name: 'Pakistani Rupee', rate: 1, locale: 'en-PK' },
  USD: { symbol: '$', name: 'US Dollar', rate: 278.50, locale: 'en-US' },
  EUR: { symbol: '€', name: 'Euro', rate: 302.15, locale: 'en-IE' },
  AED: { symbol: 'د.إ', name: 'UAE Dirham', rate: 75.83, locale: 'en-AE' },
  SAR: { symbol: '﷼', name: 'Saudi Riyal', rate: 74.27, locale: 'en-SA' },
  GBP: { symbol: '£', name: 'British Pound', rate: 352.40, locale: 'en-GB' },
  INR: { symbol: '₹', name: 'Indian Rupee', rate: 3.34, locale: 'en-IN' },
};

export type CurrencyCode = keyof typeof CURRENCIES;

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  symbol: string;
  format: (amount: number) => string;
  convertFromPKR: (amount: number) => number;
  convertToPKR: (amount: number) => number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');

  const curr = CURRENCIES[currency];
  const symbol = curr.symbol;

  const format = (amount: number) => {
    const converted = amount / curr.rate;
    return `${symbol} ${converted.toLocaleString(curr.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const convertFromPKR = (amount: number) => amount / curr.rate;
  const convertToPKR = (amount: number) => amount * curr.rate;

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, symbol, format, convertFromPKR, convertToPKR }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}

export function CurrencyDropdown() {
  const { currency, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm hover:border-blue-400 transition-colors"
      >
        <span className="font-semibold">{CURRENCIES[currency].symbol}</span>
        <span className="hidden sm:inline text-xs text-gray-600">{currency}</span>
        <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1 w-56 bg-white border border-gray-200 rounded-xl shadow-lg z-20 overflow-hidden">
            {Object.entries(CURRENCIES).map(([code, c]) => (
              <button
                key={code}
                onClick={() => { setCurrency(code as CurrencyCode); setOpen(false); }}
                className={`w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-blue-50 transition-colors ${
                  currency === code ? 'bg-blue-50' : ''
                }`}
              >
                <span className="w-8 text-center font-bold text-gray-900">{c.symbol}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{code}</p>
                  <p className="text-xs text-gray-500">{c.name}</p>
                </div>
                {currency === code && (
                  <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
