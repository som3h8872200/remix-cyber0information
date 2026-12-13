import React, { useState } from 'react';
import {
  Star,
  FolderPlus,
  Trash2,
  Download,
  FolderOpen,
  X,
  Plus,
  BookOpen,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CyberEntry, UserCollection } from '../types/cyber';
import { TargetVariables, exportEntriesToMarkdown } from '../services/storage';
import { EntryCard } from './EntryCard';

interface CollectionsViewProps {
  entries: CyberEntry[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  collections: UserCollection[];
  onCreateCollection: (name: string, description?: string) => void;
  onRenameCollection: (id: string, name: string) => void;
  onDeleteCollection: (id: string) => void;
  onRemoveFromCollection: (collectionId: string, entryId: string) => void;
  onSelectEntry: (entry: CyberEntry) => void;
  targetVars: TargetVariables;
  onNotify: (message: string) => void;
}

export const CollectionsView: React.FC<CollectionsViewProps> = ({
  entries,
  favorites,
  onToggleFavorite,
  collections,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onRemoveFromCollection,
  onSelectEntry,
  targetVars,
  onNotify,
}) => {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState<'favorites' | 'collections'>('favorites');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(
    collections[0]?.id || null
  );
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [editingNameVal, setEditingNameVal] = useState('');

  const favoriteEntries = entries.filter((e) => favorites.includes(e.id));
  const activeCollection =
    collections.find((c) => c.id === selectedCollectionId) || collections[0] || null;
  const activeCollectionEntries = activeCollection
    ? activeCollection.entryIds
        .map((id) => entries.find((e) => e.id === id))
        .filter((e): e is CyberEntry => Boolean(e))
    : [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateCollection(newName.trim(), newDesc.trim() || undefined);
    setNewName('');
    setNewDesc('');
    setActiveSubTab('collections');
  };

  const handleExportCollectionMd = (col: UserCollection) => {
    const colEntries = col.entryIds
      .map((id) => entries.find((e) => e.id === id))
      .filter((e): e is CyberEntry => Boolean(e));
    if (colEntries.length === 0) return;
    const safeFile = col.name.replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 40) || 'collection';
    exportEntriesToMarkdown(
      colEntries,
      `cyber0-${safeFile}-${new Date().toISOString().slice(0, 10)}.md`,
      `${col.name} — Cyber0information`
    );
    onNotify(t('collections.exportSuccess', { name: col.name }));
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <Star className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            <div>
              <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                {t('collections.title')}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t('collections.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab('favorites')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeSubTab === 'favorites'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>{t('collections.favoritesTab')}</span>
              <span className="font-mono tabular-nums">({favoriteEntries.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('collections')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeSubTab === 'collections'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t('collections.collectionsTab')}</span>
              <span className="font-mono tabular-nums">({collections.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* SubTab 1: Starred Favorites */}
      {activeSubTab === 'favorites' && (
        <div className="space-y-4">
          {favoriteEntries.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  exportEntriesToMarkdown(
                    favoriteEntries,
                    `cyber0-favorites-${new Date().toISOString().slice(0, 10)}.md`,
                    'Starred Favorites — Cyber0information'
                  );
                  onNotify(t('collections.exportFavoritesSuccess'));
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-cyan-500" />
                <span>{t('collections.exportMd')}</span>
              </button>
            </div>
          )}

          {favoriteEntries.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
              <Star className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400">
                {t('collections.emptyFavorites')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {favoriteEntries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  targetVars={targetVars}
                  onSelect={onSelectEntry}
                  isFavorite={true}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* SubTab 2: Named Collections */}
      {activeSubTab === 'collections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left/Start Sidebar: Create + List */}
          <div className="lg:col-span-4 space-y-4">
            <form
              onSubmit={handleCreate}
              className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 shadow-sm"
            >
              <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FolderPlus className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <span>{t('collections.createCollection')}</span>
              </h3>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t('collections.collectionName')}
                aria-label={t('collections.collectionName')}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder={t('collections.collectionDesc')}
                aria-label={t('collections.collectionDesc')}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="w-full py-2 px-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('common.add')}</span>
              </button>
            </form>

            <div className="space-y-2">
              {collections.length === 0 ? (
                <div className="p-5 text-center bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('collections.emptyCollections')}
                </div>
              ) : (
                collections.map((col) => {
                  const isSelected = activeCollection?.id === col.id;
                  return (
                    <div
                      key={col.id}
                      className={`p-3.5 rounded-xl border transition-colors ${
                        isSelected
                          ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      {editingNameId === col.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingNameVal}
                            onChange={(e) => setEditingNameVal(e.target.value)}
                            className="flex-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editingNameVal.trim()) {
                                onRenameCollection(col.id, editingNameVal.trim());
                              }
                              setEditingNameId(null);
                            }}
                            className="px-2 py-1 bg-emerald-500 text-slate-950 font-bold rounded text-xs"
                          >
                            {t('common.save')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedCollectionId(col.id)}
                          className="w-full text-start flex items-start justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {col.name}
                            </div>
                            {col.description && (
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                                {col.description}
                              </div>
                            )}
                          </div>
                          <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                            {col.entryIds.length}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right/End Content: Active Collection Entries */}
          <div className="lg:col-span-8">
            {activeCollection ? (
              <div className="space-y-4">
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between flex-wrap gap-3 shadow-sm">
                  <div>
                    <h3 className="text-sm md:text-base font-bold text-slate-900 dark:text-white">
                      {activeCollection.name}
                    </h3>
                    {activeCollection.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {activeCollection.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNameId(activeCollection.id);
                        setEditingNameVal(activeCollection.name);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      disabled={activeCollectionEntries.length === 0}
                      onClick={() => handleExportCollectionMd(activeCollection)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 hover:bg-cyan-100 dark:hover:bg-cyan-500/20 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t('collections.exportMd')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCollection(activeCollection.id)}
                      aria-label={t('collections.deleteCollection')}
                      className="px-2.5 py-1.5 rounded-lg text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('collections.deleteCollection')}</span>
                    </button>
                  </div>
                </div>

                {activeCollectionEntries.length === 0 ? (
                  <div className="p-10 text-center bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                    <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {t('collections.emptyCollectionEntries')}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeCollectionEntries.map((entry) => (
                      <div key={entry.id} className="relative group/colcard">
                        <EntryCard
                          entry={entry}
                          targetVars={targetVars}
                          onSelect={onSelectEntry}
                          isFavorite={favorites.includes(entry.id)}
                          onToggleFavorite={onToggleFavorite}
                        />
                        <button
                          type="button"
                          onClick={() => onRemoveFromCollection(activeCollection.id, entry.id)}
                          aria-label={t('collections.removeFromCollection')}
                          title={t('collections.removeFromCollection')}
                          className="mt-1.5 w-full py-1.5 px-3 rounded-lg text-xs text-red-600 dark:text-red-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center gap-1 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t('collections.removeFromCollection')}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-10 text-center bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400">
                {t('collections.emptyCollections')}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
