import React, { useEffect, useState } from 'react';
import { SongProvider } from './context/SongContext';
import { LanguageProvider } from './context/LanguageContext';
import ProjectList from './components/ProjectList/ProjectList';
import Editor from './components/Editor/Editor';
import { initAnalytics, trackPageview } from './utils/analytics';
import './App.css';

function AppContent() {
  const [view, setView] = useState('list'); // 'list' | 'editor'
  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageview(view === 'list' ? '/' : '/editor', view === 'list' ? 'Proyectos' : 'Editor');
  }, [view]);

  return (
    <div className="app">
      {view === 'list' ? (
        <ProjectList onOpen={() => setView('editor')} onNew={() => setView('editor')} />
      ) : (
        <Editor onBack={() => setView('list')} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <SongProvider>
        <AppContent />
      </SongProvider>
    </LanguageProvider>
  );
}
