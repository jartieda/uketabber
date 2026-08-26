import React, { useEffect, useState } from 'react';
import { listProjects, deleteProject, duplicateProject, loadProject, renameProject } from '../../hooks/useLocalStorage';
import { useSong } from '../../context/SongContext';
import { trackEvent } from '../../utils/analytics';

export default function ProjectList({ onOpen, onNew }) {
  const { dispatch } = useSong();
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
    if (window.confirm('¿Eliminar este proyecto?')) {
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
    setRenameValue(project.title || 'Sin título');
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
        <h1 className="app-title">🎵 UkeTAbber</h1>
        <p className="app-subtitle">Editor de tablaturas para ukelele</p>
        <button className="btn btn-primary btn-large" onClick={handleNew}>
          + Nueva canción
        </button>
      </div>

      <div className="project-list-body">
        {projects.length === 0 ? (
          <div className="empty-state">
            <p>No hay proyectos guardados todavía.</p>
            <p>¡Crea tu primera canción!</p>
          </div>
        ) : (
          <div className="project-cards">
            {projects.map((p) => (
              <div key={p.id} className="project-card" onClick={() => handleOpen(p.id)}>
                <div className="project-card-title">{p.title || 'Sin título'}</div>
                <div className="project-card-meta">
                  {p.bpm} BPM · {p.measuresCount} compases · {new Date(p.updatedAt).toLocaleDateString('es-ES')}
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
                    <button type="button" className="project-card-action" onClick={(e) => handleRenameSubmit(e, p.id)}>Guardar</button>
                    <button type="button" className="project-card-delete" onClick={handleCancelRename}>Cancelar</button>
                  </div>
                ) : (
                  <div className="project-card-actions">
                    <button
                      className="project-card-action"
                      onClick={(e) => handleStartRename(e, p)}
                      title="Renombrar"
                    >
                      Renombrar
                    </button>
                    <button
                      className="project-card-action"
                      onClick={(e) => handleDuplicate(e, p.id)}
                      title="Duplicar"
                    >
                      Duplicar
                    </button>
                    <button
                      className="project-card-delete"
                      onClick={(e) => handleDelete(e, p.id)}
                      title="Eliminar"
                    >
                      Eliminar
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
