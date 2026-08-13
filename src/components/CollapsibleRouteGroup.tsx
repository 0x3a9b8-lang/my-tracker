import React from 'react';
import {Pressable, Text, View, StyleSheet} from 'react-native';
import {Ionicons} from '@expo/vector-icons';

type CollapsibleRouteGroupProps = {
  title: string;
  count: number;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
};

export function CollapsibleRouteGroup({
  title,
  count,
  isExpanded,
  onToggle,
  children,
}: CollapsibleRouteGroupProps) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onToggle} style={styles.stackContainer}>
        {/* Stack effect - multiple cards with offsets */}
        {!isExpanded && (
          <>
            {/* Bottom card (most offset) */}
            <View style={[styles.stackCard, styles.stackCardBottom]} />
            {/* Middle card */}
            <View style={[styles.stackCard, styles.stackCardMiddle]} />
            {/* Top card (clickable) */}
            <View style={[styles.stackCard, styles.stackCardTop]}>
              <View style={styles.cardContent}>
                <View style={styles.cardHeader}>
                  <View style={styles.iconContainer}>
                    <Ionicons 
                      name="document-text" 
                      size={24} 
                      color="#6B7280" 
                    />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.count}>{count} {count === 1 ? 'route' : 'routes'}</Text>
                  </View>
                  <Ionicons 
                    name="chevron-down" 
                    size={20} 
                    color="#9CA3AF" 
                  />
                </View>
              </View>
            </View>
          </>
        )}
        
        {/* Expanded state - show header and content */}
        {isExpanded && (
          <View style={styles.expandedContainer}>
            <View style={[styles.stackCard, styles.expandedHeader]}>
              <View style={styles.cardContent}>
                <View style={styles.cardHeader}>
                  <View style={styles.iconContainer}>
                    <Ionicons 
                      name="document-text" 
                      size={24} 
                      color="#6B7280" 
                    />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.count}>{count} {count === 1 ? 'route' : 'routes'}</Text>
                  </View>
                  <Ionicons 
                    name="chevron-up" 
                    size={20} 
                    color="#9CA3AF" 
                  />
                </View>
              </View>
            </View>
            <View style={styles.expandedContent}>
              {children}
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginBottom: 12,
  },
  stackContainer: {
    position: 'relative',
    minHeight: 80,
  },
  stackCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    position: 'absolute',
    left: 0,
    right: 0,
  },
  stackCardBottom: {
    top: 8,
    left: 4,
    right: -4,
    opacity: 0.3,
    zIndex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  stackCardMiddle: {
    top: 4,
    left: 2,
    right: -2,
    opacity: 0.6,
    zIndex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  stackCardTop: {
    top: 0,
    zIndex: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  expandedContainer: {
    position: 'relative',
  },
  expandedHeader: {
    position: 'relative',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  expandedContent: {
    marginTop: 0,
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  count: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
});

