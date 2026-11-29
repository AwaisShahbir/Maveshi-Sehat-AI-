import { StyleSheet, Platform, StatusBar } from 'react-native';
import { LIGHT_THEME } from '../utils/theme';

export const getStyles = (colors = LIGHT_THEME, isDark = false) => {
  return StyleSheet.create({
    safeArea: { 
      flex: 1, 
      backgroundColor: isDark ? colors.headerBackground : colors.primary, 
    },
    header: { 
      backgroundColor: isDark ? colors.headerBackground : colors.primary, 
      paddingHorizontal: 16, 
      paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 10 : 16, 
      paddingBottom: 16,
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 20,
      borderBottomWidth: isDark ? 1 : 0,
      borderBottomColor: colors.border,
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
    },
    headerTopRow: { 
      flexDirection: 'row', 
      alignItems: 'center', 
      justifyContent: 'space-between',
    },
    backBtn: { 
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(255,255,255,0.18)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    titleContainer: { 
      flex: 1, 
      alignItems: 'center',
      marginHorizontal: 8,
    },
    headerTitle: { 
      fontSize: 18, 
      fontWeight: '800', 
      color: '#FFFFFF', 
      letterSpacing: -0.2 
    },
    headerSubtitle: { 
      fontSize: 12, 
      color: 'rgba(255,255,255,0.85)', 
      marginTop: 2, 
      fontWeight: '500' 
    },
    clearHeaderBtn: { 
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 18,
      backgroundColor: 'rgba(239, 68, 68, 0.85)',
    },
    clearHeaderText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    tabsContainer: { 
      backgroundColor: colors.card, 
      paddingVertical: 10, 
      borderBottomWidth: 1, 
      borderBottomColor: colors.border,
    },
    tabsScroll: { 
      paddingHorizontal: 16,
    },
    tabBtn: { 
      paddingVertical: 6, 
      paddingHorizontal: 16, 
      borderRadius: 20, 
      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6', 
      borderWidth: 1,
      borderColor: colors.border,
      marginRight: 8,
      minHeight: 34,
      justifyContent: 'center',
      alignItems: 'center',
    },
    tabBtnActive: { 
      backgroundColor: colors.primary, 
      borderColor: colors.primary, 
    },
    tabText: { 
      color: colors.textSecondary, 
      fontWeight: '700', 
      fontSize: 12 
    },
    tabTextActive: { 
      color: '#FFFFFF', 
      fontWeight: '800' 
    },
    subHeader: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      paddingHorizontal: 18, 
      paddingVertical: 10,
      backgroundColor: colors.background,
    },
    subHeaderText: { 
      fontSize: 12, 
      color: colors.textSecondary, 
      fontWeight: '700' 
    },
    markReadBtn: { 
      flexDirection: 'row', 
      alignItems: 'center', 
      gap: 4,
      paddingVertical: 4,
      paddingHorizontal: 8,
    },
    markReadText: { 
      fontSize: 12, 
      fontWeight: '700',
    },
    listContainer: { 
      paddingHorizontal: 16, 
      paddingBottom: 40, 
      paddingTop: 4 
    },
    notificationCard: { 
      backgroundColor: colors.card, 
      borderRadius: 16, 
      padding: 16, 
      marginBottom: 12, 
      elevation: 2, 
      shadowColor: '#000', 
      shadowOffset: { width: 0, height: 1 }, 
      shadowOpacity: isDark ? 0.25 : 0.05, 
      shadowRadius: 4,
      borderWidth: 1,
      borderColor: colors.border,
    },
    unreadCard: { 
      borderLeftWidth: 4, 
      borderLeftColor: colors.primary,
      backgroundColor: isDark ? 'rgba(5, 150, 105, 0.06)' : '#FAFCFA'
    },
    cardTopRow: { 
      flexDirection: 'row', 
      alignItems: 'flex-start', 
      marginBottom: 8 
    },
    iconAvatar: {
      width: 40,
      height: 40,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    cardHeader: { 
      flex: 1 
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    notificationTitle: { 
      flex: 1,
      fontSize: 14, 
      fontWeight: '700', 
      color: colors.textPrimary,
      lineHeight: 18,
      marginRight: 6
    },
    unreadTitle: { 
      fontWeight: '800',
    },
    unreadDot: { 
      width: 7, 
      height: 7, 
      borderRadius: 3.5, 
      backgroundColor: '#EF4444',
      marginRight: 6
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    typeBadge: { 
      paddingHorizontal: 7, 
      paddingVertical: 1.5, 
      borderRadius: 6, 
      borderWidth: 1 
    },
    typeBadgeText: { 
      fontSize: 10, 
      fontWeight: '700' 
    },
    timeText: { 
      fontSize: 11, 
      color: colors.textSecondary, 
      marginLeft: 8 
    },
    deleteBtn: {
      padding: 4,
      marginLeft: 4,
    },
    notificationMessage: { 
      fontSize: 13, 
      color: colors.textSecondary, 
      lineHeight: 19, 
      marginTop: 4,
      marginBottom: 12 
    },
    cardFooter: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      borderTopWidth: 1, 
      borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6', 
      paddingTop: 10 
    },
    readStatusText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    actionBtn: { 
      paddingVertical: 4,
      paddingHorizontal: 8,
    },
    actionBtnText: { 
      fontSize: 12, 
      fontWeight: '800' 
    },
    centerContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    emptyContainer: { 
      alignItems: 'center', 
      justifyContent: 'center',
      marginTop: 80,
      paddingHorizontal: 32,
    },
    emptyIconCircle: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#DCFCE7',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 16,
    },
    emptyTitle: { 
      fontSize: 18, 
      fontWeight: '800', 
      color: colors.textPrimary,
      marginBottom: 6,
    },
    emptyText: { 
      fontSize: 13, 
      color: colors.textSecondary, 
      fontWeight: '500',
      textAlign: 'center',
      lineHeight: 19,
    }
  });
};

export default getStyles();
