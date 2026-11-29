import React, { useEffect } from 'react';
import { View, Text, Image, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import styles from '../../styles/SplashScreenStyles';
import { getActiveSession } from '../../utils/sessionStore';
import { updateProfile } from '../../utils/profileStore';

const logoImg = require('../../../assets/images/maveshi_sehat_logo.png');

export default function SplashScreen() {
  const navigation = useNavigation();

  useEffect(() => {
    let isMounted = true;

    const checkSessionAndNavigate = async () => {
      const minDisplayTime = new Promise(resolve => setTimeout(resolve, 2000));
      const sessionPromise = getActiveSession();

      const [, session] = await Promise.all([minDisplayTime, sessionPromise]);

      if (!isMounted) return;

      if (session && session.userId) {
        // Hydrate profile store with active user session
        updateProfile(session);

        const isVet = session.role === 'vet' || session.role === 'veterinarian';
        if (isVet) {
          navigation.replace('VetDashboard');
        } else {
          navigation.replace('Dashboard');
        }
      } else {
        navigation.replace('Welcome');
      }
    };

    checkSessionAndNavigate();

    return () => {
      isMounted = false;
    };
  }, [navigation]);

  return (
    <LinearGradient
      colors={['#041D10', '#07331B', '#136737', '#1A7A43', '#136737', '#07331B', '#041D10']}
      locations={[0, 0.18, 0.38, 0.5, 0.62, 0.82, 1.0]}
      style={styles.root}
    >
      <StatusBar barStyle="light-content" backgroundColor="#041D10" hidden={false} />

      <View style={styles.content}>
        <View style={styles.logoCircle}>
          <Image source={logoImg} style={styles.logoImage} resizeMode="cover" />
        </View>
        <Text style={styles.mainTitle}>Maveshi Sehat AI</Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Pakistan's #1 Livestock AI</Text>
      </View>
    </LinearGradient>
  );
}
