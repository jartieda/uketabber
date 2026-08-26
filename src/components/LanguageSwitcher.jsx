import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageSwitcher() {
  const { language, setLanguage, translate } = useLanguage();

  return (
    <label className="language-switcher">
      <span>{translate('language')}</span>
      <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label={translate('language')}>
        <option value="es">{translate('spanish')}</option>
        <option value="en">{translate('english')}</option>
      </select>
    </label>
  );
}
