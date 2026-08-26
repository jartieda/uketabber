import React, { createContext, useContext, useEffect, useState } from 'react';

const LANGUAGE_STORAGE_KEY = 'uketabber_language';

const translations = {
  es: {
    language: 'Idioma',
    spanish: 'Español',
    english: 'English',
    appSubtitle: 'Editor de tablaturas para ukelele',
    newSong: 'Nueva canción',
    noProjects: 'No hay proyectos guardados todavía.',
    createFirstSong: '¡Crea tu primera canción!',
    untitled: 'Sin título',
    save: 'Guardar',
    cancel: 'Cancelar',
    rename: 'Renombrar',
    duplicate: 'Duplicar',
    delete: 'Eliminar',
    deleteConfirm: '¿Eliminar este proyecto?',
    backToProjects: 'Proyectos',
    titlePlaceholder: 'Título de la canción',
    tuning: 'Afinación',
    timeSignature: 'Compás',
    duration: 'Duración',
    addNote: 'Añadir nota',
    note: 'Nota',
    addNoteButton: 'Nota',
    measure: 'Compás',
    addMeasure: 'Compás',
    selectedNote: 'Nota',
    stop: 'Stop',
    play: 'Play',
    copy: 'Copiar',
    image: 'Imagen',
    tab: 'Tablatura',
    saved: 'Proyecto guardado',
    copied: 'Tablatura copiada al portapapeles',
    noContentToExport: 'No hay nada que exportar todavía.',
    imageExportError: 'Error al exportar la imagen.',
    measureInfo: 'Compás {measure}, nota {note}, cuerda {string}',
    tunings: {
      'high-g': 'High-G (G4-C4-E4-A4)',
      'low-g': 'Low-G (G3-C4-E4-A4)',
      'd-tuning': 'Afinación D (A4-D4-F#4-B4)',
      baritone: 'Barítono (D3-G3-B3-E4)',
    },
    durations: ['Redonda', 'Blanca', 'Negra', 'Corchea', 'Semicorchea'],
  },
  en: {
    language: 'Language',
    spanish: 'Español',
    english: 'English',
    appSubtitle: 'Ukulele tablature editor',
    newSong: 'New song',
    noProjects: 'No saved projects yet.',
    createFirstSong: 'Create your first song!',
    untitled: 'Untitled',
    save: 'Save',
    cancel: 'Cancel',
    rename: 'Rename',
    duplicate: 'Duplicate',
    delete: 'Delete',
    deleteConfirm: 'Delete this project?',
    backToProjects: 'Projects',
    titlePlaceholder: 'Song title',
    tuning: 'Tuning',
    timeSignature: 'Time signature',
    duration: 'Duration',
    addNote: 'Add note',
    note: 'Note',
    addNoteButton: 'Note',
    measure: 'Measure',
    addMeasure: 'Measure',
    selectedNote: 'Note',
    stop: 'Stop',
    play: 'Play',
    copy: 'Copy',
    image: 'Image',
    tab: 'Tablature',
    saved: 'Project saved',
    copied: 'Tablature copied to clipboard',
    noContentToExport: 'There is nothing to export yet.',
    imageExportError: 'Error exporting the image.',
    measureInfo: 'Measure {measure}, note {note}, string {string}',
    tunings: {
      'high-g': 'High-G (G4-C4-E4-A4)',
      'low-g': 'Low-G (G3-C4-E4-A4)',
      'd-tuning': 'D tuning (A4-D4-F#4-B4)',
      baritone: 'Baritone (D3-G3-B3-E4)',
    },
    durations: ['Whole note', 'Half note', 'Quarter note', 'Eighth note', 'Sixteenth note'],
  },
};

const LanguageContext = createContext(null);

function getInitialLanguage() {
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (stored === 'en' || stored === 'es') return stored;
  return window.navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  function translate(key, values = {}) {
    const value = key.split('.').reduce((result, part) => result?.[part], translations[language]);
    if (typeof value !== 'string') return key;
    return value.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? `{${name}}`);
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, translate, translations: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
