'use client';

import { useState, createContext, useContext, ReactNode } from 'react';
import { UploadedFile } from '@/types';

interface AppState {
  uploadedFiles: Record<string, UploadedFile>;
  processingResults: Record<string, Record<string, unknown>>;
  addFile: (module: string, file: UploadedFile) => void;
  addResult: (module: string, result: Record<string, unknown>) => void;
  clearModule: (module: string) => void;
}

const StateContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, UploadedFile>>({});
  const [processingResults, setProcessingResults] = useState<Record<string, Record<string, unknown>>>({});

  const addFile = (module: string, file: UploadedFile) => {
    setUploadedFiles(prev => ({ ...prev, [module]: file }));
  };

  const addResult = (module: string, result: Record<string, unknown>) => {
    setProcessingResults(prev => ({ ...prev, [module]: result }));
  };

  const clearModule = (module: string) => {
    setUploadedFiles(prev => {
      const next = { ...prev };
      delete next[module];
      return next;
    });
    setProcessingResults(prev => {
      const next = { ...prev };
      delete next[module];
      return next;
    });
  };

  return (
    <StateContext.Provider value={{ uploadedFiles, processingResults, addFile, addResult, clearModule }}>
      {children}
    </StateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error('useAppState must be used within AppProvider');
  return ctx;
}
