import React, { useEffect, useState } from 'react';
import { listProjects, deleteProject, duplicateProject, loadProject, renameProject } from '../../hooks/useLocalStorage';
import { useSong } from '../../context/SongContext';
import { trackEvent } from '../../utils/analytics';
import { useLanguage } from '../../context/LanguageContext';
import LanguageSwitcher from '../LanguageSwitcher';

export default function ProjectList({ onOpen, onNew }) {
  const { dispatch } = useSong();
  const { language, translate } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [renameId, setRenameId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  function refresh() {
    setProjects(listProjects());
  }

  useEffect(() => {
    refresh();
  }, []);

  function handleOpen(id) {
    const song = loadProject(id);
    if (song) {
      dispatch({ type: 'LOAD_SONG', payload: song });
      trackEvent('open_song');
      onOpen();
    }
  }

  function handleDelete(e, id) {
    e.stopPropagation();
    if (window.confirm(translate('deleteConfirm'))) {
      deleteProject(id);
      trackEvent('delete_song');
      refresh();
    }
  }

  function handleDuplicate(e, id) {
    e.stopPropagation();
    duplicateProject(id);
    trackEvent('duplicate_song');
    refresh();
  }

  function handleStartRename(e, project) {
    e.stopPropagation();
    setRenameId(project.id);
    setRenameValue(project.title || translate('untitled'));
  }

  function handleCancelRename(e) {
    e.stopPropagation();
    setRenameId(null);
    setRenameValue('');
  }

  function handleRenameSubmit(e, id) {
    e.stopPropagation();
    renameProject(id, renameValue);
    trackEvent('rename_song');
    setRenameId(null);
    setRenameValue('');
    refresh();
  }

  function handleNew() {
    dispatch({ type: 'NEW_SONG' });
    trackEvent('new_song');
    onNew();
  }

  return (
    <div className="project-list">
      <div className="project-list-header">
        <LanguageSwitcher />
        <h1 className="app-title">🎵 UkeTAbber</h1>
        <p className="app-subtitle">{translate('appSubtitle')}</p>
        <button className="btn btn-primary btn-large" onClick={handleNew}>
          + {translate('newSong')}
        </button>
      </div>

      <div className="project-list-body">
        {projects.length === 0 ? (
          <div className="empty-state">
            <p>{translate('noProjects')}</p>
            <p>{translate('createFirstSong')}</p>
          </div>
        ) : (
          <div className="project-cards">
            {projects.map((p) => (
              <div key={p.id} className="project-card" onClick={() => handleOpen(p.id)}>
                <div className="project-card-title">{p.title || translate('untitled')}</div>
                <div className="project-card-meta">
                  {p.bpm} BPM · {p.measuresCount} {translate('measure').toLowerCase()} · {new Date(p.updatedAt).toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US')}
                </div>
                {renameId === p.id ? (
                  <div className="project-rename-row" onClick={(e) => e.stopPropagation()}>
                    <input
                      className="project-rename-input"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameSubmit(e, p.id);
                        if (e.key === 'Escape') handleCancelRename(e);
                      }}
                    />
                    <button type="button" className="project-card-action" onClick={(e) => handleRenameSubmit(e, p.id)}>{translate('save')}</button>
                    <button type="button" className="project-card-delete" onClick={handleCancelRename}>{translate('cancel')}</button>
                  </div>
                ) : (
                  <div className="project-card-actions">
                    <button
                      className="project-card-action"
                      onClick={(e) => handleStartRename(e, p)}
                      title={translate('rename')}
                    >
                      {translate('rename')}
                    </button>
                    <button
                      className="project-card-action"
                      onClick={(e) => handleDuplicate(e, p.id)}
                      title={translate('duplicate')}
                    >
                      {translate('duplicate')}
                    </button>
                    <button
                      className="project-card-delete"
                      onClick={(e) => handleDelete(e, p.id)}
                      title={translate('delete')}
                    >
                      {translate('delete')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
