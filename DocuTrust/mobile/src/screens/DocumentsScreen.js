import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { shadow } from '../core/theme/shadows';
import { spacing } from '../core/theme/spacing';
import { type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { DocumentsListPresenter } from '../microservices/documents/presenters';
import { STATUS_FILTERS, DOC_TYPES } from '../microservices/documents/model';
import { usePullRefresh } from '../core/utils/usePullRefresh';
import Screen from '../components/Screen';
import SearchBar from '../components/SearchBar';
import Chip from '../components/Chip';
import FileTabCard from '../components/FileTabCard';
import EmptyState from '../components/EmptyState';
import AppCard from '../components/AppCard';
import AppButton from '../components/AppButton';

export default function DocumentsScreen({ navigation }) {
  const { palette, scheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [state, presenter] = usePresenter(() => new DocumentsListPresenter(navigation));
  const { refreshing, onRefresh } = usePullRefresh(() => presenter.refresh());
  const [filters, setFilters] = useState(presenter.filters);
  const [searchText, setSearchText] = useState('');

  // FIXED: Safely handle missing data
  const data = state.data || {};
  const items = data.items || [];
  const folders = data.folders || [];

  useEffect(() => {
    presenter.load();
    const unsub = navigation.addListener('focus', () => presenter.refresh());
    return unsub;
  }, [presenter, navigation]);

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    presenter.setFilter(key, value);
  };

  const folderName = (id) => {
    const f = folders.find((x) => String(x.id) === String(id));
    return f ? f.name : 'Folder';
  };

  const goSearch = () => {
    setSearchText('');
    navigation.navigate('Search');
  };

  return (
      <View style={styles.screenRoot}>
        <Screen
            title="The Vault"
            eyebrow={`${data.total || 0} document${data.total === 1 ? '' : 's'} under seal`}
            loading={state.status === 'loading' && !items.length}
            refreshing={refreshing}
            onRefresh={onRefresh}
        >
          {/* Drive-style search entry point */}
          <SearchBar value={searchText} onChangeText={setSearchText} onSubmit={goSearch} placeholder="Search the vault" />

          {/* Quick destinations */}
          <View style={styles.quickRow}>
            <Chip label="Folders" onPress={() => navigation.navigate('Folders')} />
            <Chip label="Trash" onPress={() => navigation.navigate('Trash')} />
          </View>

          {/* Filters grouped into one card */}
          <AppCard style={styles.filterCard}>
            <Text style={styles.filterLabel}>Status</Text>
            <View style={styles.chipRow}>
              {STATUS_FILTERS.map((f) => (
                  <Chip key={f.value || 'all'} label={f.label} active={(filters.status || '') === f.value} onPress={() => setFilter('status')(f.value)} />
              ))}
            </View>

            <Text style={styles.filterLabel}>Type</Text>
            <View style={styles.chipRow}>
              <Chip label="All types" active={!filters.type} onPress={() => setFilter('type')('')} />
              {DOC_TYPES.slice(0, 8).map((t) => (
                  <Chip key={t.value} label={t.label} active={filters.type === t.value} onPress={() => setFilter('type')(t.value)} />
              ))}
            </View>

            {folders.length ? (
                <React.Fragment>
                  <Text style={styles.filterLabel}>Folder</Text>
                  <View style={[styles.chipRow, styles.chipRowLast]}>
                    <Chip label="No folder" active={!filters.folder} onPress={() => setFilter('folder')('')} />
                    {folders.map((f) => (
                        <Chip key={String(f.id)} label={f.name} active={String(filters.folder) === String(f.id)} onPress={() => setFilter('folder')(String(f.id))} />
                    ))}
                  </View>
                </React.Fragment>
            ) : null}
          </AppCard>

          <Text style={styles.resultCount}>{items.length} of {data.total || items.length} shown</Text>

          {state.status === 'error' ? (
              <EmptyState variant="vault" title="Could not open the vault" message={state.error} actionLabel="Try again" onAction={() => presenter.load()} />
          ) : state.status === 'empty' ? (
              <EmptyState
                  variant="folder"
                  title="No documents match"
                  message={filters.status || filters.type || filters.folder ? 'Loosen a filter to see more.' : 'Seal your first document.'}
                  actionLabel="Upload document"
                  onAction={() => navigation.navigate('UploadDocument')}
              />
          ) : (
              // FIXED: Safely map over items
              items.map((doc) => (
                  <FileTabCard
                      key={String(doc.id)}
                      doc={doc}
                      onPress={() => navigation.navigate('DocumentDetail', { id: doc.id })}
                      meta={`${relativeLabel(doc)} · ${folderName(doc.folderId)}`}
                  />
              ))
          )}

          {data.hasMore ? (
              <AppButton label={`Load more (${(data.total || 0) - items.length} left)`} variant="ghost" loading={state.status === 'loading'} onPress={() => presenter.loadMore()} style={styles.loadMore} />
          ) : null}
        </Screen>

        {/* Floating seal action — pinned to the screen root, outside the ScrollView,
            so it stays fixed on screen while the content scrolls */}
        <TouchableOpacity
            style={styles.fab}
            onPress={() => navigation.navigate('UploadDocument')}
            activeOpacity={0.8}
            accessibilityLabel="Seal a new document"
        >
          {/* White on blue-500 would be 3.7:1 in dark, so the glyph flips to
              parchment (5.1:1) — same treatment as AppButton's dark CTA. */}
          <Text style={[styles.fabText, { color: scheme === 'dark' ? palette.parchment : '#FFFFFF' }]}>+</Text>
        </TouchableOpacity>
      </View>
  );
}

function relativeLabel(doc) {
  if (doc.status === 'pending_review') return 'Awaiting review';
  if (doc.daysLeft !== null && doc.daysLeft !== undefined && doc.daysLeft <= 30) return `${doc.daysLeft} d to expiry`;
  return 'Active';
}

const makeStyles = (palette) => StyleSheet.create({
  screenRoot: { flex: 1 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginTop: spacing(3) },
  filterCard: { marginTop: spacing(3) },
  filterLabel: { ...type.micro, fontSize: 10, marginBottom: spacing(1.5) },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginBottom: spacing(3) },
  chipRowLast: { marginBottom: 0 },
  resultCount: { ...type.micro, fontSize: 10, marginTop: spacing(3), marginBottom: spacing(2) },
  loadMore: { marginTop: spacing(2) },
  fab: {
    position: 'absolute',
    bottom: spacing(6),
    right: spacing(4),
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    elevation: 6,
    zIndex: 10,
  },
  fabText: {
    fontSize: 28,
    color: '#FFFFFF',
    fontWeight: '300',
    marginTop: -2,
  },
});
