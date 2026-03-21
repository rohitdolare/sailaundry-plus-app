import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiRequestError } from '../services/apiClient';
import {
  CATALOG_UNITS,
  CatalogItem,
  CatalogPrice,
  CatalogServiceType,
  CatalogCategory,
  CatalogUnit,
  createCategory,
  createItem,
  createPrice,
  createServiceType,
  deleteCategory,
  deleteItem,
  deletePrice,
  deleteServiceType,
  listCategories,
  listItems,
  listPrices,
  listServiceTypes,
  updateCategory,
  updateItem,
  updatePrice,
  updateServiceType,
} from '../services/catalogService';
import { RegisteredUser } from '../services/customerService';

type Props = {
  user: RegisteredUser;
  accessToken: string | null;
};

type FormKind = 'category' | 'service' | 'item' | 'price';

export default function BranchAdminCatalogScreen({ user, accessToken }: Props) {
  const insets = useSafeAreaInsets();
  const tabBarOffset = 56;

  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [serviceTypes, setServiceTypes] = useState<CatalogServiceType[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [prices, setPrices] = useState<CatalogPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState<string | 'all'>('all');

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [formKind, setFormKind] = useState<FormKind | null>(null);
  const [detailItem, setDetailItem] = useState<CatalogItem | null>(null);

  const [catName, setCatName] = useState('');
  const [svcCode, setSvcCode] = useState('');
  const [svcName, setSvcName] = useState('');
  const [savingSvc, setSavingSvc] = useState(false);
  const [itemCategoryId, setItemCategoryId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemUnit, setItemUnit] = useState<CatalogUnit>('PIECE');
  const [savingCat, setSavingCat] = useState(false);
  const [savingItem, setSavingItem] = useState(false);

  const [priceItem, setPriceItem] = useState<CatalogItem | null>(null);
  const [priceService, setPriceService] = useState<CatalogServiceType | null>(null);
  const [priceAmount, setPriceAmount] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);
  const [itemPickOpen, setItemPickOpen] = useState(false);
  const [servicePickOpen, setServicePickOpen] = useState(false);

  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [editingCategory, setEditingCategory] = useState<CatalogCategory | null>(null);
  const [editingService, setEditingService] = useState<CatalogServiceType | null>(null);
  const [editingPrice, setEditingPrice] = useState<CatalogPrice | null>(null);
  const [manageOpen, setManageOpen] = useState(false);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map(c => [c.id, c.name])),
    [categories],
  );
  const serviceMap = useMemo(
    () => Object.fromEntries(serviceTypes.map(s => [s.id, s])),
    [serviceTypes],
  );

  const pricesByItem = useMemo(() => {
    const m: Record<string, CatalogPrice[]> = {};
    for (const p of prices) {
      if (!m[p.itemId]) m[p.itemId] = [];
      m[p.itemId].push(p);
    }
    return m;
  }, [prices]);

  const loadAll = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      setBanner('Sign in required to manage the catalog.');
      return;
    }
    setBanner(null);
    try {
      const [cRes, stRes, iRes, pRes] = await Promise.all([
        listCategories(accessToken),
        listServiceTypes(accessToken),
        listItems(accessToken),
        listPrices(accessToken),
      ]);
      setCategories(cRes.categories);
      setServiceTypes(stRes.serviceTypes);
      setItems(iRes.items);
      setPrices(pRes.prices);
      setItemCategoryId(prev => {
        if (prev && cRes.categories.some(c => c.id === prev)) return prev;
        return cRes.categories[0]?.id ?? null;
      });
    } catch (e) {
      const msg = e instanceof ApiRequestError ? e.message : 'Could not load catalog.';
      setBanner(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  React.useEffect(() => {
    setLoading(true);
    loadAll();
  }, [loadAll]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAll();
  };

  const openForm = (kind: FormKind) => {
    setAddMenuOpen(false);
    setEditingItem(null);
    setEditingCategory(null);
    setEditingService(null);
    setEditingPrice(null);
    if (kind === 'price' && detailItem) {
      setPriceItem(detailItem);
      setDetailItem(null);
    } else if (kind === 'price') {
      setPriceService(null);
      setPriceAmount('');
      if (items[0]) setPriceItem(items[0]);
      else setPriceItem(null);
    }
    setFormKind(kind);
  };

  const closeForm = () => {
    setFormKind(null);
    setCatName('');
    setSvcCode('');
    setSvcName('');
    setItemName('');
    setPriceAmount('');
    setEditingItem(null);
    setEditingCategory(null);
    setEditingService(null);
    setEditingPrice(null);
    if (!detailItem) setPriceItem(null);
    setPriceService(null);
  };

  const beginEditItem = (item: CatalogItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategoryId(item.categoryId);
    const u = item.unit?.toUpperCase();
    setItemUnit((CATALOG_UNITS.includes(u as CatalogUnit) ? u : 'PIECE') as CatalogUnit);
    setDetailItem(null);
    setFormKind('item');
  };

  const beginEditCategory = (cat: CatalogCategory) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setManageOpen(false);
    setFormKind('category');
  };

  const beginEditService = (st: CatalogServiceType) => {
    setEditingService(st);
    setSvcCode(st.code);
    setSvcName(st.name);
    setManageOpen(false);
    setFormKind('service');
  };

  const beginEditPrice = (priceRow: CatalogPrice, forItem: CatalogItem) => {
    const st = serviceTypes.find(s => s.id === priceRow.serviceTypeId) ?? null;
    setEditingPrice(priceRow);
    setPriceItem(forItem);
    setPriceService(st);
    setPriceAmount(String(priceRow.amount));
    setDetailItem(null);
    setFormKind('price');
  };

  const submitCategory = async () => {
    if (!accessToken || !catName.trim()) return;
    setSavingCat(true);
    setBanner(null);
    try {
      if (editingCategory) {
        const { category } = await updateCategory(accessToken, editingCategory.id, {
          name: catName.trim(),
        });
        setCategories(prev =>
          prev.map(c => (c.id === category.id ? category : c)).sort((a, b) => a.sortOrder - b.sortOrder),
        );
        closeForm();
        Alert.alert('Saved', `“${category.name}” updated.`);
      } else {
        const { category } = await createCategory(accessToken, { name: catName.trim() });
        setCategories(prev => [...prev, category].sort((a, b) => a.sortOrder - b.sortOrder));
        if (!itemCategoryId) setItemCategoryId(category.id);
        closeForm();
        Alert.alert('Done', `“${category.name}” is live.`);
      }
    } catch (e) {
      Alert.alert('Error', e instanceof ApiRequestError ? e.message : 'Could not save category.');
    } finally {
      setSavingCat(false);
    }
  };

  const submitServiceType = async () => {
    if (!accessToken) return;
    if (!svcName.trim()) {
      Alert.alert('Required', 'Enter a display name.');
      return;
    }
    setSavingSvc(true);
    try {
      if (editingService) {
        const { serviceType } = await updateServiceType(accessToken, editingService.id, {
          name: svcName.trim(),
        });
        setServiceTypes(prev =>
          prev.map(s => (s.id === serviceType.id ? serviceType : s)).sort((a, b) => a.sortOrder - b.sortOrder),
        );
        closeForm();
        Alert.alert('Saved', `“${serviceType.name}” updated.`);
      } else {
        const code = svcCode.trim().toUpperCase().replace(/\s+/g, '_');
        if (!code) {
          Alert.alert('Required', 'Enter a code (e.g. WASH).');
          setSavingSvc(false);
          return;
        }
        const { serviceType } = await createServiceType(accessToken, { code, name: svcName.trim() });
        setServiceTypes(prev =>
          [...prev, serviceType].sort((a, b) => a.sortOrder - b.sortOrder),
        );
        closeForm();
        Alert.alert('Done', `Service “${serviceType.name}” added.`);
      }
    } catch (e) {
      Alert.alert('Error', e instanceof ApiRequestError ? e.message : 'Could not save service.');
    } finally {
      setSavingSvc(false);
    }
  };

  const submitItem = async () => {
    if (!accessToken || !itemCategoryId || !itemName.trim()) {
      Alert.alert('Missing', 'Pick a category and name the item.');
      return;
    }
    setSavingItem(true);
    try {
      if (editingItem) {
        const { item } = await updateItem(accessToken, editingItem.id, {
          categoryId: itemCategoryId,
          name: itemName.trim(),
          unit: itemUnit,
        });
        setItems(prev =>
          prev.map(i => (i.id === item.id ? item : i)).sort((a, b) => a.sortOrder - b.sortOrder),
        );
        closeForm();
        Alert.alert('Saved', `“${item.name}” updated.`);
      } else {
        const { item } = await createItem(accessToken, {
          categoryId: itemCategoryId,
          name: itemName.trim(),
          unit: itemUnit,
        });
        setItems(prev => [...prev, item].sort((a, b) => a.sortOrder - b.sortOrder));
        closeForm();
        Alert.alert('Done', `“${item.name}” is in the menu.`);
      }
    } catch (e) {
      Alert.alert('Error', e instanceof ApiRequestError ? e.message : 'Could not save item.');
    } finally {
      setSavingItem(false);
    }
  };

  const submitPrice = async () => {
    if (!accessToken || !priceItem) {
      Alert.alert('Missing', 'Choose an item.');
      return;
    }
    if (!editingPrice && !priceService) {
      Alert.alert('Almost', 'Choose a service type.');
      return;
    }
    const amt = parseFloat(priceAmount.replace(/,/g, ''));
    if (Number.isNaN(amt) || amt < 0) {
      Alert.alert('Amount', 'Enter a valid amount.');
      return;
    }
    setSavingPrice(true);
    try {
      if (editingPrice) {
        const { price } = await updatePrice(accessToken, editingPrice.id, { amount: amt });
        setPrices(prev => prev.map(p => (p.id === price.id ? price : p)));
        closeForm();
        Alert.alert('Saved', `Price updated to ₹${amt}.`);
      } else if (priceService) {
        const { price } = await createPrice(accessToken, {
          itemId: priceItem.id,
          serviceTypeId: priceService.id,
          amount: amt,
          currency: 'INR',
        });
        setPrices(prev => [...prev.filter(p => p.id !== price.id), price]);
        closeForm();
        Alert.alert('Done', `₹${amt} · ${priceItem.name} · ${priceService.name}`);
      }
    } catch (e) {
      Alert.alert('Error', e instanceof ApiRequestError ? e.message : 'Could not save price.');
    } finally {
      setSavingPrice(false);
    }
  };

  const confirmDeleteCategory = (cat: CatalogCategory) => {
    if (!accessToken) return;
    Alert.alert(
      'Delete category?',
      `“${cat.name}” will be removed only if it has no items.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory(accessToken, cat.id);
              if (filterCategoryId === cat.id) setFilterCategoryId('all');
              await loadAll();
            } catch (e) {
              Alert.alert('Could not delete', e instanceof ApiRequestError ? e.message : 'Try again.');
            }
          },
        },
      ],
    );
  };

  const confirmDeleteService = (st: CatalogServiceType) => {
    if (!accessToken) return;
    Alert.alert(
      'Delete service type?',
      `“${st.name}” can be removed only if no prices use it.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteServiceType(accessToken, st.id);
              await loadAll();
            } catch (e) {
              Alert.alert('Could not delete', e instanceof ApiRequestError ? e.message : 'Try again.');
            }
          },
        },
      ],
    );
  };

  const confirmDeleteItem = (item: CatalogItem) => {
    if (!accessToken) return;
    Alert.alert(
      'Delete this item?',
      `“${item.name}” and its prices will be removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(accessToken, item.id);
              setItems(prev => prev.filter(i => i.id !== item.id));
              setPrices(prev => prev.filter(p => p.itemId !== item.id));
              setDetailItem(null);
              closeForm();
            } catch (e) {
              Alert.alert('Could not delete', e instanceof ApiRequestError ? e.message : 'Try again.');
            }
          },
        },
      ],
    );
  };

  const confirmDeletePrice = (p: CatalogPrice) => {
    if (!accessToken) return;
    Alert.alert('Remove this price?', 'You can add it again later.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePrice(accessToken, p.id);
            setPrices(prev => prev.filter(x => x.id !== p.id));
            if (editingPrice?.id === p.id) closeForm();
          } catch (e) {
            Alert.alert('Could not remove', e instanceof ApiRequestError ? e.message : 'Try again.');
          }
        },
      },
    ]);
  };

  const filteredItems = useMemo(() => {
    let list = items;
    if (filterCategoryId !== 'all') {
      list = list.filter(i => i.categoryId === filterCategoryId);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(i => i.name.toLowerCase().includes(q));
    }
    return [...list].sort(
      (a, b) =>
        (categoryMap[a.categoryId] || '').localeCompare(categoryMap[b.categoryId] || '') ||
        a.name.localeCompare(b.name),
    );
  }, [items, filterCategoryId, search, categoryMap]);

  const stats = useMemo(
    () => ({
      categories: categories.length,
      services: serviceTypes.length,
      items: items.length,
      prices: prices.length,
    }),
    [categories.length, serviceTypes.length, items.length, prices.length],
  );

  if (!accessToken) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
        <Ionicons name="lock-closed-outline" size={44} color={COLORS.muted} />
        <Text style={styles.emptyTitle}>Sign in required</Text>
        <Text style={styles.emptySub}>Branch admin sign-in unlocks catalog tools.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Loading your menu…</Text>
      </View>
    );
  }

  const fabBottom = Math.max(insets.bottom, 12) + tabBarOffset;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollInner,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + fabBottom + 16 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroGlow} />
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroKicker}>PRICE LIST</Text>
              <Text style={styles.heroTitle}>Catalog</Text>
            </View>
            <View style={styles.heroIconWrap}>
              <Ionicons name="restaurant-outline" size={26} color="#C4B5FD" />
            </View>
          </View>
          <Text style={styles.heroSub}>
            Scan what you offer at a glance. Tap anything to see details — add new rows with +.
          </Text>
          <View style={styles.heroActions}>
            {user.branchId ? (
              <Text style={styles.branchPill}>Branch · {user.branchId}</Text>
            ) : null}
            <Pressable onPress={() => setManageOpen(true)} style={styles.manageLink}>
              <Ionicons name="settings-outline" size={16} color={COLORS.accent} />
              <Text style={styles.manageLinkText}>Manage categories & services</Text>
            </Pressable>
          </View>
        </View>

        {banner ? (
          <View style={styles.banner}>
            <Ionicons name="warning-outline" size={18} color="#FFCDD2" />
            <Text style={styles.bannerText}>{banner}</Text>
          </View>
        ) : null}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{stats.categories}</Text>
            <Text style={styles.statLabel}>Categories</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{stats.services}</Text>
            <Text style={styles.statLabel}>Services</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{stats.items}</Text>
            <Text style={styles.statLabel}>Items</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{stats.prices}</Text>
            <Text style={styles.statLabel}>Prices</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={20} color={COLORS.muted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search items…"
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={22} color={COLORS.muted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterScrollInner}>
          <Pressable
            onPress={() => setFilterCategoryId('all')}
            style={[styles.filterChip, filterCategoryId === 'all' && styles.filterChipOn]}>
            <Text style={[styles.filterChipText, filterCategoryId === 'all' && styles.filterChipTextOn]}>
              All
            </Text>
          </Pressable>
          {categories.map(c => {
            const on = filterCategoryId === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setFilterCategoryId(c.id)}
                style={[styles.filterChip, on && styles.filterChipOn]}>
                <Text style={[styles.filterChipText, on && styles.filterChipTextOn]}>{c.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionTitle}>
          Menu preview
          <Text style={styles.sectionCount}> · {filteredItems.length} shown</Text>
        </Text>

        {filteredItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🧺</Text>
            <Text style={styles.emptyCardTitle}>Nothing here yet</Text>
            <Text style={styles.emptyCardSub}>
              {items.length === 0
                ? 'Add categories, items, and prices with the + button.'
                : 'Try another filter or search.'}
            </Text>
            <Pressable onPress={() => setAddMenuOpen(true)} style={styles.emptyCta}>
              <Ionicons name="add" size={22} color="#fff" />
              <Text style={styles.emptyCtaText}>Add to catalog</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.cards}>
            {filteredItems.map(it => {
              const cat = categoryMap[it.categoryId] || '—';
              const itemPrices = pricesByItem[it.id] || [];
              return (
                <Pressable
                  key={it.id}
                  onPress={() => setDetailItem(it)}
                  style={({ pressed }) => [styles.itemCard, pressed && styles.itemCardPressed]}>
                  <View style={styles.itemCardTop}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{cat}</Text>
                    </View>
                    <View style={styles.unitPill}>
                      <Text style={styles.unitPillText}>{it.unit}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemCardName}>{it.name}</Text>
                  {itemPrices.length === 0 ? (
                    <Text style={styles.noPrice}>No prices — tap to add</Text>
                  ) : (
                    <View style={styles.priceRow}>
                      {itemPrices.slice(0, 3).map(p => {
                        const st = serviceMap[p.serviceTypeId];
                        return (
                          <View key={p.id} style={styles.priceChip}>
                            <Text style={styles.priceChipAmt}>₹{p.amount}</Text>
                            <Text style={styles.priceChipSvc} numberOfLines={1}>
                              {st?.name ?? '—'}
                            </Text>
                          </View>
                        );
                      })}
                      {itemPrices.length > 3 ? (
                        <Text style={styles.morePrices}>+{itemPrices.length - 3}</Text>
                      ) : null}
                    </View>
                  )}
                  <View style={styles.chevronHint}>
                    <Text style={styles.tapHint}>Details</Text>
                    <Ionicons name="chevron-forward" size={16} color={COLORS.muted} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Pressable
        onPress={() => setAddMenuOpen(true)}
        style={({ pressed }) => [styles.fab, { bottom: fabBottom }, pressed && styles.fabPressed]}
        accessibilityRole="button"
        accessibilityLabel="Add to catalog">
        <Ionicons name="add" size={32} color="#0F1929" />
      </Pressable>

      {/* Add menu */}
      <Modal visible={addMenuOpen} animationType="fade" transparent>
        <Pressable style={styles.menuBackdrop} onPress={() => setAddMenuOpen(false)}>
          <Pressable style={[styles.menuSheet, { paddingBottom: insets.bottom + 20 }]} onPress={e => e.stopPropagation()}>
            <View style={styles.menuGrab} />
            <Text style={styles.menuTitle}>What do you want to add?</Text>
            <View style={styles.menuGrid}>
              <Pressable
                style={styles.menuTile}
                onPress={() => {
                  openForm('category');
                }}>
                <View style={[styles.menuTileIcon, { backgroundColor: 'rgba(79,142,247,0.2)' }]}>
                  <Ionicons name="folder-open" size={28} color="#7CB3FF" />
                </View>
                <Text style={styles.menuTileLabel}>Category</Text>
                <Text style={styles.menuTileHint}>Group items</Text>
              </Pressable>
              <Pressable
                style={styles.menuTile}
                onPress={() => {
                  openForm('service');
                }}>
                <View style={[styles.menuTileIcon, { backgroundColor: 'rgba(52,211,153,0.2)' }]}>
                  <Ionicons name="construct" size={28} color="#6EE7B7" />
                </View>
                <Text style={styles.menuTileLabel}>Service type</Text>
                <Text style={styles.menuTileHint}>Wash, dry clean…</Text>
              </Pressable>
              <Pressable
                style={styles.menuTile}
                onPress={() => {
                  openForm('item');
                }}>
                <View style={[styles.menuTileIcon, { backgroundColor: 'rgba(251,146,60,0.2)' }]}>
                  <Ionicons name="shirt" size={28} color="#FDBA74" />
                </View>
                <Text style={styles.menuTileLabel}>Item</Text>
                <Text style={styles.menuTileHint}>Shirt, blanket…</Text>
              </Pressable>
              <Pressable
                style={styles.menuTile}
                onPress={() => {
                  openForm('price');
                }}>
                <View style={[styles.menuTileIcon, { backgroundColor: 'rgba(167,139,250,0.25)' }]}>
                  <Ionicons name="cash" size={28} color="#C4B5FD" />
                </View>
                <Text style={styles.menuTileLabel}>Price</Text>
                <Text style={styles.menuTileHint}>Link ₹ to service</Text>
              </Pressable>
            </View>
            <Pressable onPress={() => setAddMenuOpen(false)} style={styles.menuCancel}>
              <Text style={styles.menuCancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Form modal */}
      <Modal visible={formKind !== null} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.formOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.formBackdrop} onPress={closeForm} />
          <View style={[styles.formSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.formHeader}>
              <Pressable onPress={closeForm} hitSlop={12}>
                <Text style={styles.formClose}>Close</Text>
              </Pressable>
              <Text style={styles.formTitle} numberOfLines={1}>
                {formKind === 'category' && (editingCategory ? 'Edit category' : 'New category')}
                {formKind === 'service' && (editingService ? 'Edit service' : 'New service type')}
                {formKind === 'item' && (editingItem ? 'Edit item' : 'New item')}
                {formKind === 'price' && (editingPrice ? 'Edit price' : 'Set price')}
              </Text>
              <View style={{ width: 48 }} />
            </View>

            {formKind === 'category' ? (
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={styles.formLead}>Creates a section in your menu (e.g. Garments).</Text>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Garments"
                  placeholderTextColor={COLORS.muted}
                  value={catName}
                  onChangeText={setCatName}
                />
                <Pressable
                  onPress={submitCategory}
                  disabled={savingCat || !catName.trim()}
                  style={[styles.formPrimary, (!catName.trim() || savingCat) && styles.formPrimaryDisabled]}>
                  {savingCat ? (
                    <ActivityIndicator color="#0F1929" />
                  ) : (
                    <Text style={styles.formPrimaryText}>
                      {editingCategory ? 'Save changes' : 'Create category'}
                    </Text>
                  )}
                </Pressable>
                {editingCategory ? (
                  <Pressable
                    onPress={() => confirmDeleteCategory(editingCategory)}
                    style={styles.formDanger}>
                    <Text style={styles.formDangerText}>Delete category</Text>
                  </Pressable>
                ) : null}
              </ScrollView>
            ) : null}

            {formKind === 'service' ? (
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={styles.formLead}>Used when you attach a price (e.g. WASH, DRY_CLEAN).</Text>
                <Text style={styles.label}>Code</Text>
                {editingService ? (
                  <Text style={styles.readonlyBox}>{editingService.code}</Text>
                ) : (
                  <TextInput
                    style={styles.input}
                    placeholder="WASH"
                    placeholderTextColor={COLORS.muted}
                    autoCapitalize="characters"
                    value={svcCode}
                    onChangeText={setSvcCode}
                  />
                )}
                <Text style={styles.label}>Display name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Wash & fold"
                  placeholderTextColor={COLORS.muted}
                  value={svcName}
                  onChangeText={setSvcName}
                />
                <Pressable
                  onPress={submitServiceType}
                  disabled={
                    savingSvc ||
                    !svcName.trim() ||
                    (!editingService && !svcCode.trim())
                  }
                  style={[
                    styles.formPrimary,
                    (!svcName.trim() || savingSvc || (!editingService && !svcCode.trim())) &&
                      styles.formPrimaryDisabled,
                  ]}>
                  {savingSvc ? (
                    <ActivityIndicator color="#0F1929" />
                  ) : (
                    <Text style={styles.formPrimaryText}>
                      {editingService ? 'Save changes' : 'Create service'}
                    </Text>
                  )}
                </Pressable>
                {editingService ? (
                  <Pressable
                    onPress={() => confirmDeleteService(editingService)}
                    style={styles.formDanger}>
                    <Text style={styles.formDangerText}>Delete service type</Text>
                  </Pressable>
                ) : null}
              </ScrollView>
            ) : null}

            {formKind === 'item' ? (
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={styles.formLead}>An article you charge for, under one category.</Text>
                <Text style={styles.label}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  {categories.map(c => {
                    const on = itemCategoryId === c.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setItemCategoryId(c.id)}
                        style={[styles.chip, on && styles.chipOn]}>
                        <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.name}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                {categories.length === 0 ? (
                  <Text style={styles.formWarn}>Add a category first (use +).</Text>
                ) : null}
                <Text style={styles.label}>Item name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Formal shirt"
                  placeholderTextColor={COLORS.muted}
                  value={itemName}
                  onChangeText={setItemName}
                />
                <Text style={styles.label}>Unit</Text>
                <View style={styles.chipRow}>
                  {CATALOG_UNITS.map(u => {
                    const on = itemUnit === u;
                    return (
                      <Pressable key={u} onPress={() => setItemUnit(u)} style={[styles.chip, on && styles.chipOn]}>
                        <Text style={[styles.chipText, on && styles.chipTextOn]}>{u}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Pressable
                  onPress={submitItem}
                  disabled={savingItem || !itemCategoryId || !itemName.trim()}
                  style={[
                    styles.formPrimary,
                    (!itemCategoryId || !itemName.trim() || savingItem) && styles.formPrimaryDisabled,
                  ]}>
                  {savingItem ? (
                    <ActivityIndicator color="#0F1929" />
                  ) : (
                    <Text style={styles.formPrimaryText}>
                      {editingItem ? 'Save changes' : 'Add item'}
                    </Text>
                  )}
                </Pressable>
                {editingItem ? (
                  <Pressable
                    onPress={() => confirmDeleteItem(editingItem)}
                    style={styles.formDanger}>
                    <Text style={styles.formDangerText}>Delete item</Text>
                  </Pressable>
                ) : null}
              </ScrollView>
            ) : null}

            {formKind === 'price' ? (
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={styles.formLead}>
                  {editingPrice
                    ? 'Update the amount for this item and service.'
                    : 'One price per item + service pair.'}
                </Text>
                <Text style={styles.label}>Item</Text>
                {editingPrice && priceItem ? (
                  <View style={[styles.selectRow, styles.selectRowDisabled]}>
                    <Text style={styles.selectValue}>{priceItem.name}</Text>
                  </View>
                ) : (
                  <Pressable onPress={() => setItemPickOpen(true)} style={styles.selectRow}>
                    <Text style={priceItem ? styles.selectValue : styles.selectPlaceholder}>
                      {priceItem ? priceItem.name : 'Choose item…'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color={COLORS.muted} />
                  </Pressable>
                )}
                <Text style={styles.label}>Service</Text>
                {editingPrice && priceItem && priceService ? (
                  <View style={[styles.selectRow, styles.selectRowDisabled]}>
                    <Text style={styles.selectValue}>
                      {priceService.name} ({priceService.code})
                    </Text>
                  </View>
                ) : editingPrice && priceItem ? (
                  <View style={[styles.selectRow, styles.selectRowDisabled]}>
                    <Text style={styles.selectPlaceholder}>Service · {editingPrice.serviceTypeId}</Text>
                  </View>
                ) : (
                  <Pressable onPress={() => setServicePickOpen(true)} style={styles.selectRow}>
                    <Text style={priceService ? styles.selectValue : styles.selectPlaceholder}>
                      {priceService ? `${priceService.name} (${priceService.code})` : 'Choose service…'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color={COLORS.muted} />
                  </Pressable>
                )}
                <Text style={styles.label}>Amount (₹)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="decimal-pad"
                  value={priceAmount}
                  onChangeText={setPriceAmount}
                />
                <Pressable
                  onPress={submitPrice}
                  disabled={savingPrice || !priceItem || (!editingPrice && !priceService)}
                  style={[
                    styles.formPrimary,
                    (savingPrice || !priceItem || (!editingPrice && !priceService)) &&
                      styles.formPrimaryDisabled,
                  ]}>
                  {savingPrice ? (
                    <ActivityIndicator color="#0F1929" />
                  ) : (
                    <Text style={styles.formPrimaryText}>
                      {editingPrice ? 'Update price' : 'Save price'}
                    </Text>
                  )}
                </Pressable>
                {editingPrice ? (
                  <Pressable
                    onPress={() => confirmDeletePrice(editingPrice)}
                    style={styles.formDanger}>
                    <Text style={styles.formDangerText}>Remove this price</Text>
                  </Pressable>
                ) : null}
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Item detail */}
      <Modal visible={detailItem !== null} animationType="slide" transparent>
        <View style={styles.detailOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailItem(null)} />
          <View style={[styles.detailSheet, { paddingBottom: insets.bottom + 20 }]}>
            {detailItem ? (
              <>
                <View style={styles.detailGrab} />
                <View style={styles.detailHead}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{categoryMap[detailItem.categoryId] || '—'}</Text>
                  </View>
                  <View style={styles.unitPill}>
                    <Text style={styles.unitPillText}>{detailItem.unit}</Text>
                  </View>
                </View>
                <Text style={styles.detailTitle}>{detailItem.name}</Text>
                <Text style={styles.detailSub}>Slug · {detailItem.slug}</Text>

                <View style={styles.detailToolbar}>
                  <Pressable
                    onPress={() => beginEditItem(detailItem)}
                    style={({ pressed }) => [styles.detailToolBtn, pressed && styles.pressed]}>
                    <Ionicons name="pencil" size={18} color={COLORS.accent} />
                    <Text style={styles.detailToolLabel}>Edit item</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => confirmDeleteItem(detailItem)}
                    style={({ pressed }) => [styles.detailToolBtn, styles.detailToolDanger, pressed && styles.pressed]}>
                    <Ionicons name="trash-outline" size={18} color="#F87171" />
                    <Text style={styles.detailToolLabelDanger}>Delete</Text>
                  </Pressable>
                </View>

                <Text style={styles.detailSection}>Prices</Text>
                {(pricesByItem[detailItem.id] || []).length === 0 ? (
                  <Text style={styles.detailEmpty}>No prices yet.</Text>
                ) : (
                  (pricesByItem[detailItem.id] || []).map(p => {
                    const st = serviceMap[p.serviceTypeId];
                    return (
                      <View key={p.id} style={styles.detailPriceRow}>
                        <View style={styles.detailPriceLeft}>
                          <Text style={styles.detailSvcName}>{st?.name ?? p.serviceTypeId}</Text>
                          <Text style={styles.detailSvcCode}>{st?.code}</Text>
                        </View>
                        <Text style={styles.detailAmt}>₹{p.amount}</Text>
                        <View style={styles.detailPriceActions}>
                          <Pressable
                            hitSlop={8}
                            onPress={() => beginEditPrice(p, detailItem)}
                            style={styles.iconBtn}>
                            <Ionicons name="pencil" size={18} color={COLORS.accent} />
                          </Pressable>
                          <Pressable
                            hitSlop={8}
                            onPress={() => confirmDeletePrice(p)}
                            style={styles.iconBtn}>
                            <Ionicons name="trash-outline" size={18} color="#F87171" />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })
                )}

                <Pressable
                  style={styles.detailCta}
                  onPress={() => {
                    setEditingPrice(null);
                    setPriceItem(detailItem);
                    setDetailItem(null);
                    setFormKind('price');
                    setPriceService(null);
                    setPriceAmount('');
                  }}>
                  <Ionicons name="add-circle-outline" size={22} color="#0F1929" />
                  <Text style={styles.detailCtaText}>Add price for this item</Text>
                </Pressable>
                <Pressable onPress={() => setDetailItem(null)} style={styles.detailDismiss}>
                  <Text style={styles.detailDismissText}>Back to overview</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal visible={manageOpen} animationType="slide" transparent>
        <Pressable style={styles.menuBackdrop} onPress={() => setManageOpen(false)}>
          <View style={[styles.manageSheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.menuGrab} />
            <Text style={styles.menuTitle}>Categories & services</Text>
            <Text style={styles.manageLead}>
              Tap edit to change a name, or delete when nothing depends on it.
            </Text>
            <ScrollView style={styles.manageScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.manageSection}>Categories</Text>
              {categories.length === 0 ? (
                <Text style={styles.manageEmpty}>No categories yet.</Text>
              ) : (
                categories.map(cat => (
                  <View key={cat.id} style={styles.manageRow}>
                    <Text style={styles.manageRowTitle} numberOfLines={2}>
                      {cat.name}
                    </Text>
                    <View style={styles.manageRowActions}>
                      <Pressable onPress={() => beginEditCategory(cat)} hitSlop={10} style={styles.iconBtn}>
                        <Ionicons name="pencil" size={20} color={COLORS.accent} />
                      </Pressable>
                      <Pressable onPress={() => confirmDeleteCategory(cat)} hitSlop={10} style={styles.iconBtn}>
                        <Ionicons name="trash-outline" size={20} color="#F87171" />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}

              <Text style={styles.manageSection}>Service types</Text>
              {serviceTypes.length === 0 ? (
                <Text style={styles.manageEmpty}>No service types yet.</Text>
              ) : (
                serviceTypes.map(st => (
                  <View key={st.id} style={styles.manageRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.manageRowTitle}>{st.name}</Text>
                      <Text style={styles.manageRowSub}>{st.code}</Text>
                    </View>
                    <View style={styles.manageRowActions}>
                      <Pressable onPress={() => beginEditService(st)} hitSlop={10} style={styles.iconBtn}>
                        <Ionicons name="pencil" size={20} color={COLORS.accent} />
                      </Pressable>
                      <Pressable onPress={() => confirmDeleteService(st)} hitSlop={10} style={styles.iconBtn}>
                        <Ionicons name="trash-outline" size={20} color="#F87171" />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
            <Pressable onPress={() => setManageOpen(false)} style={styles.menuCancel}>
              <Text style={styles.menuCancelText}>Done</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={itemPickOpen} animationType="fade" transparent>
        <Pressable style={styles.pickerBackdrop} onPress={() => setItemPickOpen(false)}>
          <View style={[styles.pickerSheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.pickerTitle}>Pick item</Text>
            <FlatList
              data={items}
              keyExtractor={x => x.id}
              ListEmptyComponent={<Text style={styles.modalEmpty}>No items.</Text>}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.pickerRow}
                  onPress={() => {
                    setPriceItem(item);
                    setItemPickOpen(false);
                  }}>
                  <Text style={styles.pickerRowText}>{item.name}</Text>
                  <Text style={styles.pickerRowSub}>{categoryMap[item.categoryId]}</Text>
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>

      <Modal visible={servicePickOpen} animationType="fade" transparent>
        <Pressable style={styles.pickerBackdrop} onPress={() => setServicePickOpen(false)}>
          <View style={[styles.pickerSheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.pickerTitle}>Pick service</Text>
            <FlatList
              data={serviceTypes}
              keyExtractor={x => x.id}
              ListEmptyComponent={<Text style={styles.modalEmpty}>No service types.</Text>}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.pickerRow}
                  onPress={() => {
                    setPriceService(item);
                    setServicePickOpen(false);
                  }}>
                  <Text style={styles.pickerRowText}>{item.name}</Text>
                  <Text style={styles.pickerRowSub}>{item.code}</Text>
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const COLORS = {
  dark: '#0F1929',
  card: '#161F2E',
  border: 'rgba(255,255,255,0.1)',
  white: '#FFFFFF',
  muted: 'rgba(255,255,255,0.45)',
  accent: '#A78BFA',
  fabBg: '#C4B5FD',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.dark },
  centered: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  scrollInner: { paddingHorizontal: 20 },
  loadingText: { color: COLORS.muted, marginTop: 12, fontSize: 15 },
  hero: { marginBottom: 20, position: 'relative' },
  heroGlow: {
    position: 'absolute',
    top: -30,
    right: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(167,139,250,0.12)',
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroKicker: {
    color: '#C4B5FD',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  heroTitle: { fontSize: 32, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  heroIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(167,139,250,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.35)',
  },
  heroSub: {
    marginTop: 12,
    fontSize: 15,
    color: COLORS.muted,
    lineHeight: 22,
    maxWidth: '92%',
  },
  heroActions: { marginTop: 14, gap: 12, alignSelf: 'stretch' },
  branchPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
  },
  manageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  manageLinkText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(229,57,53,0.15)',
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(229,57,53,0.25)',
  },
  bannerText: { flex: 1, color: '#FFCDD2', fontSize: 14, lineHeight: 20 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  statNum: { fontSize: 22, fontWeight: '800', color: '#fff' },
  statLabel: { fontSize: 10, color: COLORS.muted, marginTop: 4, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 16, color: '#fff' },
  filterScroll: { marginBottom: 8 },
  filterScrollInner: { gap: 8, paddingVertical: 4 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  filterChipOn: {
    borderColor: 'rgba(167,139,250,0.55)',
    backgroundColor: 'rgba(167,139,250,0.18)',
  },
  filterChipText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' },
  filterChipTextOn: { color: '#F5F3FF' },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    marginTop: 8,
    marginBottom: 14,
  },
  sectionCount: { fontWeight: '600', color: COLORS.muted, fontSize: 15 },
  cards: { gap: 12 },
  itemCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemCardPressed: { opacity: 0.92 },
  itemCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(79,142,247,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.3)',
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#93C5FD' },
  unitPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  unitPillText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  itemCardName: { fontSize: 18, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  noPrice: { marginTop: 10, fontSize: 13, color: 'rgba(251,146,60,0.9)', fontStyle: 'italic' },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  priceChip: {
    backgroundColor: 'rgba(167,139,250,0.12)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.25)',
    minWidth: 72,
  },
  priceChipAmt: { fontSize: 15, fontWeight: '800', color: '#E9D5FF' },
  priceChipSvc: { fontSize: 10, color: COLORS.muted, marginTop: 2 },
  morePrices: { alignSelf: 'center', color: COLORS.muted, fontSize: 13, fontWeight: '700' },
  chevronHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 12,
  },
  tapHint: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyCardTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  emptyCardSub: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    backgroundColor: COLORS.fabBg,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyCtaText: { color: '#0F1929', fontSize: 16, fontWeight: '800' },
  fab: {
    position: 'absolute',
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.fabBg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  fabPressed: { transform: [{ scale: 0.96 }] },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    backgroundColor: '#121a28',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  menuGrab: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: 16,
  },
  menuTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 18 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  menuTile: {
    width: '47%',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  menuTileIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  menuTileLabel: { fontSize: 16, fontWeight: '800', color: '#fff' },
  menuTileHint: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  menuCancel: { alignItems: 'center', paddingVertical: 16, marginTop: 8 },
  menuCancelText: { fontSize: 16, fontWeight: '700', color: COLORS.muted },
  formOverlay: { flex: 1, justifyContent: 'flex-end' },
  formBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  formSheet: {
    backgroundColor: '#0c1220',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 8,
    maxHeight: '88%',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingVertical: 8,
  },
  formClose: { fontSize: 16, fontWeight: '700', color: COLORS.accent },
  formTitle: { fontSize: 17, fontWeight: '800', color: '#fff' },
  formLead: { fontSize: 14, color: COLORS.muted, lineHeight: 20, marginBottom: 16 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    color: '#fff',
    marginBottom: 14,
  },
  chipScroll: { marginBottom: 12, maxHeight: 48 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  chipOn: { borderColor: 'rgba(167,139,250,0.55)', backgroundColor: 'rgba(167,139,250,0.15)' },
  chipText: { color: COLORS.muted, fontSize: 13, fontWeight: '600' },
  chipTextOn: { color: '#F5F3FF' },
  formWarn: { color: '#FDBA74', marginBottom: 12, fontSize: 13 },
  formPrimary: {
    backgroundColor: COLORS.fabBg,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  formPrimaryDisabled: { opacity: 0.45 },
  formPrimaryText: { fontSize: 17, fontWeight: '800', color: '#0F1929' },
  formDanger: {
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 16,
    marginTop: 4,
  },
  formDangerText: { fontSize: 16, fontWeight: '700', color: '#F87171' },
  readonlyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.muted,
    marginBottom: 14,
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 14,
  },
  selectPlaceholder: { color: COLORS.muted, fontSize: 16 },
  selectValue: { color: '#fff', fontSize: 16, flex: 1 },
  selectRowDisabled: { opacity: 0.85 },
  manageSheet: {
    backgroundColor: '#121a28',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '88%',
  },
  manageScroll: { maxHeight: 420 },
  manageLead: { fontSize: 14, color: COLORS.muted, lineHeight: 20, marginBottom: 16 },
  manageSection: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 8,
    marginBottom: 10,
  },
  manageEmpty: { color: COLORS.muted, fontSize: 14, marginBottom: 12 },
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  manageRowTitle: { fontSize: 16, fontWeight: '700', color: '#fff', flex: 1 },
  manageRowSub: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  manageRowActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailOverlay: { flex: 1, justifyContent: 'flex-end' },
  detailSheet: {
    backgroundColor: '#121a28',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 22,
    paddingTop: 10,
    maxHeight: '85%',
  },
  detailGrab: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: 16,
  },
  detailHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginTop: 14, letterSpacing: -0.5 },
  detailSub: { fontSize: 13, color: COLORS.muted, marginTop: 6 },
  detailToolbar: { flexDirection: 'row', gap: 10, marginTop: 16 },
  detailToolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(167,139,250,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.25)',
  },
  detailToolDanger: {
    backgroundColor: 'rgba(248,113,113,0.08)',
    borderColor: 'rgba(248,113,113,0.25)',
  },
  detailToolLabel: { fontSize: 14, fontWeight: '700', color: COLORS.accent },
  detailToolLabelDanger: { fontSize: 14, fontWeight: '700', color: '#F87171' },
  detailSection: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 1,
    marginTop: 22,
    marginBottom: 10,
  },
  detailEmpty: { color: COLORS.muted, fontSize: 14, marginBottom: 8 },
  detailPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  detailPriceLeft: { flex: 1, minWidth: 0 },
  detailPriceActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailSvcName: { fontSize: 15, fontWeight: '700', color: '#fff' },
  detailSvcCode: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  detailAmt: { fontSize: 18, fontWeight: '800', color: COLORS.fabBg, minWidth: 56, textAlign: 'right' },
  iconBtn: { padding: 6 },
  detailCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.fabBg,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 20,
  },
  detailCtaText: { fontSize: 16, fontWeight: '800', color: '#0F1929' },
  detailDismiss: { alignItems: 'center', paddingVertical: 16 },
  detailDismissText: { fontSize: 16, fontWeight: '600', color: COLORS.muted },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerSheet: {
    backgroundColor: '#121a28',
    borderRadius: 16,
    maxHeight: '70%',
    padding: 16,
  },
  pickerTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 12 },
  pickerRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerRowText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  pickerRowSub: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  modalEmpty: { textAlign: 'center', color: COLORS.muted, padding: 24 },
  emptyTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 12 },
  emptySub: { color: COLORS.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
