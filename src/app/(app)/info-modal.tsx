import React, {useEffect, useRef} from 'react';
import {View, Text, Pressable, Animated, Dimensions} from 'react-native';
import {useRouter, useLocalSearchParams} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get('window');

export default function InfoModalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    icon?: string;
    iconColor?: string;
    title?: string;
    reminders?: string;
    autoCloseAfter?: string;
  }>();

  const slideAnim = useRef(new Animated.Value(-500)).current; // Start off-screen above
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();

  const icon = (params.icon as keyof typeof Ionicons.glyphMap) || 'information-circle';
  const iconColor = params.iconColor || '#1E63DA';
  const title = params.title || 'Information';
  const reminders = params.reminders ? JSON.parse(params.reminders) : [];
  const autoCloseAfter = params.autoCloseAfter ? Number(params.autoCloseAfter) : undefined;

  const handleClose = React.useCallback(() => {
    // Stop any running animations first
    slideAnim.stopAnimation();
    opacityAnim.stopAnimation();
    
    // Slide up and fade out
    const animation = Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -500,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]);
    
    animation.start((finished) => {
      if (finished) {
        // Only navigate if animation completed successfully
        router.back();
      }
    });
  }, [slideAnim, opacityAnim, router]);

  useEffect(() => {
    let isMounted = true;
    
    // Slide down from top and fade in on mount
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    if (autoCloseAfter) {
      const timer = setTimeout(() => {
        if (isMounted) {
          handleClose();
        }
      }, autoCloseAfter);
      
      return () => {
        isMounted = false;
        clearTimeout(timer);
        // Stop any running animations
        slideAnim.stopAnimation();
        opacityAnim.stopAnimation();
      };
    }
    
    return () => {
      isMounted = false;
      // Stop any running animations on unmount
      slideAnim.stopAnimation();
      opacityAnim.stopAnimation();
    };
  }, [slideAnim, opacityAnim, autoCloseAfter, handleClose]);

  return (
    <Pressable 
      className="flex-1"
      onPress={handleClose}
      style={{width: SCREEN_WIDTH, height: SCREEN_HEIGHT}}
    >
      <Animated.View
        style={{
          width: SCREEN_WIDTH,
          paddingTop: insets.top,
          transform: [{translateY: slideAnim}],
          opacity: opacityAnim,
        }}
        className="items-center px-5"
        pointerEvents="box-none"
      >
        <View
          className="rounded-b-3xl px-6 py-8 w-full"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            borderBottomLeftRadius: 24,
            borderBottomRightRadius: 24,
          }}
          pointerEvents="auto"
        >
            <View className="items-center mb-6">
              <View 
                className="w-20 h-20 rounded-full justify-center items-center mb-4" 
                style={{backgroundColor: iconColor}}
              >
                <Ionicons name={icon} size={40} color="#FFFFFF" />
              </View>
              <Text className="text-neutral-0 text-3xl font-extrabold mb-3 text-center">
                {title}
              </Text>
            </View>
            <View className="mb-6">
              <Text className="text-neutral-0 text-base mb-4 font-semibold">Important reminders:</Text>
              <View>
                {reminders.map((reminder: string, index: number) => (
                  <View key={index} className="flex-row items-start mb-3">
                    <Text className="text-neutral-0 text-base mr-3">•</Text>
                    <Text className="text-neutral-0 text-base flex-1 leading-6">{reminder}</Text>
                  </View>
                ))}
              </View>
            </View>
            <Pressable
              className="bg-primary-blue rounded-xl py-4 px-6 items-center mt-2"
              onPress={handleClose}
            >
              <Text className="text-neutral-0 font-bold text-lg">Got it</Text>
            </Pressable>
          </View>
      </Animated.View>
    </Pressable>
  );
}

