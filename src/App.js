import React, { useState } from 'react';
import { SongProvider } from './context/SongContext';
import ProjectList from './components/ProjectList/ProjectList';
import Editor from './components/Editor/Editor';
import './App.css';

export default function App() {
  const [view, setView] = useState('list'); // 'list' | 'editor'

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
