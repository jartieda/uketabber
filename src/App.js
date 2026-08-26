import React, { useEffect, useState } from 'react';
import { SongProvider } from './context/SongContext';
import ProjectList from './components/ProjectList/ProjectList';
import Editor from './components/Editor/Editor';
import { initAnalytics, trackPageview } from './utils/analytics';
import './App.css';

export default function App() {
  const [view, setView] = useState('list'); // 'list' | 'editor'

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageview(view === 'list' ? '/' : '/editor', view === 'list' ? 'Proyectos' : 'Editor');
  }, [view]);

  return (
    <SongProvider>
      <div className="app">
        {view === 'list' ? (
          <ProjectList
            onOpen={() => setView('editor')}
            onNew={() => setView('editor')}
          />
        ) : (
          <Editor onBack={() => setView('list')} />
        )}
      </div>
    </SongProvider>
  );
}
