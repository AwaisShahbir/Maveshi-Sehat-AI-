import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  Animated,
  NativeModules,
  NativeEventEmitter,
  PermissionsAndroid,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getProfile } from '../../utils/profileStore';
import { getSessionAiMessages, setSessionAiMessages, clearSessionAiMessages } from '../../utils/aiChatSessionStore';
import { t, useTranslation } from '../../utils/translate';
import { useTheme } from '../../utils/themeContext';
import fonts from '../../styles/fonts';
import { getStyles } from '../../styles/ChatbotScreenStyles';

const { AudioModule } = NativeModules;
const BASE_URL = 'https://maveshi-sehat-api.onrender.com';

// High reliability fetcher with automatic host fallback for Android (10.0.2.2 <-> localhost <-> 127.0.0.1)
const tryFetch = async (endpoint, options = {}) => {
  const hosts = Platform.OS === 'android'
    ? ['https://maveshi-sehat-api.onrender.com', 'https://maveshi-sehat-api.onrender.com', 'http://127.0.0.1:5000']
    : ['https://maveshi-sehat-api.onrender.com'];

  let lastErr = null;
  for (const host of hosts) {
    try {
      const res = await fetch(`${host}${endpoint}`, options);
      return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
};

const FARMER_SUGGESTIONS = {
  en: [
    { id: '1', title: t('Cow has high fever and milk dropped') },
    { id: '2', title: t('Vaccination schedule for cow and buffalo') },
    { id: '3', title: t('How to protect cattle from heat stress in summer') },
    { id: '4', title: t('Best feed formulation to increase milk yield') },
  ],
  ur: [
    { id: '1', title: t('Cow has high fever and milk dropped') },
    { id: '2', title: t('Vaccination schedule for cow and buffalo') },
    { id: '3', title: t('How to protect cattle from heat stress in summer') },
    { id: '4', title: t('Best feed formulation to increase milk yield') },
  ],
};

const VET_SUGGESTIONS = {
  en: [
    { id: '1', title: t('Acute Mastitis first-line antibiotic protocol') },
    { id: '2', title: t('Oxytetracycline dosage for 450kg buffalo') },
    { id: '3', title: t('Differential diagnosis for high fever and petechiae') },
    { id: '4', title: t('Calcium infusion rate in post-parturient Milk Fever') },
  ],
  ur: [
    { id: '1', title: t('Acute Mastitis first-line antibiotic protocol') },
    { id: '2', title: t('Oxytetracycline dosage for 450kg buffalo') },
    { id: '3', title: t('Differential diagnosis for high fever and petechiae') },
    { id: '4', title: t('Calcium infusion rate in post-parturient Milk Fever') },
  ],
};

export default function ChatbotScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { isUrdu } = useTranslation();
  const { colors, isDark } = useTheme();
  const styles = React.useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const flatListRef = useRef(null);

  const [profile, setProfile] = useState(getProfile());
  const isVet = profile.role === 'vet' || profile.role === 'veterinarian';
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [serviceStatus, setServiceStatus] = useState({ enabled: true });
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingMsgId, setPlayingMsgId] = useState(null);
  const [loadingAudioId, setLoadingAudioId] = useState(null);
  const recordingTimerRef = useRef(null);

  // Pulse animation for recording
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Scoped User ID Helper to prevent cross-user data leakage
  const getScopedUserId = (prof) => {
    if (!prof) return null;
    if (prof.userId) return `uid_${prof.userId}`;
    if (prof.id) return `uid_${prof.id}`;
    if (prof.phone) return `phone_${prof.phone.replace(/\D/g, '')}`;
    if (prof.phoneNumber) return `phone_${prof.phoneNumber.replace(/\D/g, '')}`;
    if (prof.userName && prof.userName !== 'farmer' && prof.userName !== 'guest') {
      return `user_${prof.userName.trim().toLowerCase().replace(/\s+/g, '_')}`;
    }
    return null;
  };

  // Check admin service status on mount
  useEffect(() => {
    const checkServiceStatus = async () => {
      try {
        const res = await tryFetch('/api/chat/status');
        if (res.ok) {
          const data = await res.json();
          if (data && data.enabled !== undefined) {
            setServiceStatus(data);
          }
        }
      } catch (err) {
        console.warn('Failed to fetch AI assistant status:', err);
      }
    };
    checkServiceStatus();
  }, []);

  // Handle in-app deep navigation to screens
  const handleNavigate = (screenTarget) => {
    if (!screenTarget) return;
    const cleanTarget = screenTarget.trim();

    if (isVet) {
      const vetScreenMap = {
        'VetCases': 'VetCases',
        'cases': 'VetCases',
        'VetPrescriptions': 'VetPrescriptions',
        'prescriptions': 'VetPrescriptions',
        'VetHealthRecords': 'VetHealthRecords',
        'HealthRecords': 'VetHealthRecords',
        'healthrecords': 'VetHealthRecords',
        'records': 'VetHealthRecords',
        'VetConsultations': 'VetConsultations',
        'consultations': 'VetConsultations',
        'CommunityForum': 'CommunityForum',
        'forum': 'CommunityForum',
        'VetProfile': 'VetProfile',
        'Profile': 'VetProfile',
        'VetDashboard': 'VetDashboard',
        'Dashboard': 'VetDashboard',
      };
      const vetTarget = vetScreenMap[cleanTarget];
      if (vetTarget) {
        try {
          navigation.navigate(vetTarget);
        } catch (e) {
          console.warn('Vet navigation failed for screen:', cleanTarget, e);
        }
      }
      return;
    }

    const screenMap = {
      'VeterinariansList': 'VeterinariansList',
      'Veterinarians': 'VeterinariansList',
      'vets': 'VeterinariansList',
      'doctors': 'VeterinariansList',
      'AiScan': 'AiScan',
      'aiscan': 'AiScan',
      'scan': 'AiScan',
      'HealthRecords': 'HealthRecords',
      'healthrecords': 'HealthRecords',
      'records': 'HealthRecords',
      'Vaccination': 'Vaccination',
      'vaccination': 'Vaccination',
      'Marketplace': 'Marketplace',
      'marketplace': 'Marketplace',
      'pharmacy': 'Marketplace',
      'HeatAlert': 'HeatAlert',
      'heatalert': 'HeatAlert',
      'heat': 'HeatAlert',
      'CommunityForum': 'CommunityForum',
      'forum': 'CommunityForum',
      'MyConsultations': 'MyConsultations',
      'consultations': 'MyConsultations',
      'Dashboard': 'Dashboard',
      'Profile': 'Profile',
    };

    const target = screenMap[cleanTarget] || cleanTarget;
    try {
      navigation.navigate(target);
    } catch (e) {
      console.warn('Navigation failed for screen:', cleanTarget, e);
    }
  };

  // Initialize initial greeting dynamically based on user role (Farmer vs Vet)
  useEffect(() => {
    const currentProfile = getProfile();
    setProfile(currentProfile);
    const userIsVet = currentProfile.role === 'vet' || currentProfile.role === 'veterinarian';
    const userName = currentProfile.fullName || currentProfile.userName || '';

    // If session history already exists in current session, restore it
    const existingSession = getSessionAiMessages(currentProfile.role);
    if (existingSession && Array.isArray(existingSession) && existingSession.length > 0) {
      setMessages(existingSession);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 150);
      return;
    }

    let greetingText = '';
    if (userIsVet) {
      greetingText = `Assalam-o-Alaikum ${userName || ''}! I am Sehat Assistant. How can I help your livestock today?`;
    } else {
      greetingText = `Assalam-o-Alaikum ${userName || ''}! I am Sehat Assistant. How can I help your livestock today?`;
    }

    const welcomeMsg = {
      id: 'welcome-1',
      role: 'assistant',
      content: greetingText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      provider: userIsVet
        ? (t('Clinical Co-Pilot'))
        : (t('Sehat Assistant')),
    };

    setMessages([welcomeMsg]);
    setSessionAiMessages(currentProfile.role, [welcomeMsg]);

    return () => {
      // Stop any ongoing audio on unmount
      if (AudioModule && AudioModule.stopSound) {
        AudioModule.stopSound().catch(() => { });
      }
    };
  }, [isUrdu]);

  // Handle pulse animation during voice recording
  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.25,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      pulseAnim.setValue(1);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      setRecordingSeconds(0);
    }

    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, [isRecording]);

  // Listen for native audio playback completion to toggle "Listen" / "Stop" button state
  useEffect(() => {
    let sub = null;
    try {
      if (AudioModule) {
        const eventEmitter = new NativeEventEmitter(AudioModule);
        sub = eventEmitter.addListener('onAudioPlaybackFinished', () => {
          setPlayingMsgId(null);
        });
      }
    } catch (e) {
      console.warn('NativeEventEmitter setup error:', e);
    }

    return () => {
      if (sub && sub.remove) {
        sub.remove();
      }
    };
  }, []);

  const handlePlayAudio = async (item) => {
    if (!item) return;

    if (playingMsgId === item.id) {
      try {
        if (AudioModule && AudioModule.stopSound) {
          await AudioModule.stopSound();
        }
      } catch (e) { }
      setPlayingMsgId(null);
      return;
    }

    try {
      let audioUrl = item.audioUrl;
      if (!audioUrl) {
        setLoadingAudioId(item.id);
        const ttsRes = await tryFetch('/api/chat/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: item.content }),
        });
        const ttsData = await ttsRes.json();
        setLoadingAudioId(null);
        if (ttsData.success && ttsData.audioUrl) {
          audioUrl = ttsData.audioUrl;
          item.audioUrl = audioUrl;
          setMessages((prev) =>
            prev.map((m) => (m.id === item.id ? { ...m, audioUrl } : m))
          );
        }
      }

      if (audioUrl) {
        const fullUrl = audioUrl.startsWith('http') ? audioUrl : `${BASE_URL}${audioUrl}`;
        setPlayingMsgId(item.id);
        if (AudioModule && AudioModule.playSound) {
          await AudioModule.playSound(fullUrl);
        }
      }
    } catch (err) {
      console.warn('Audio playback error:', err);
      setPlayingMsgId(null);
      setLoadingAudioId(null);
    }
  };

  const handleSend = async (manualText = null) => {
    const textToSend = (manualText || inputText).trim();
    if (!textToSend || loading) return;

    const userMessageId = Date.now().toString();
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newUserMsg = {
      id: userMessageId,
      role: 'user',
      content: textToSend,
      time: currentTime,
    };

    const updatedHistory = [...messages, newUserMsg];
    setMessages(updatedHistory);
    setSessionAiMessages(profile.role, updatedHistory);
    setInputText('');
    setLoading(true);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    const appendAssistantMessage = (assistantMsg) => {
      setMessages((prev) => {
        const next = [...prev, assistantMsg];
        setSessionAiMessages(profile.role, next);
        return next;
      });
    };

    try {
      // Prepare history payload for AI (exclude initial welcome greeting)
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome-1' && m.id !== 'welcome-reset')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          content: m.content,
        }));

      const response = await tryFetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
          userId: getScopedUserId(profile),
          role: isVet ? 'vet' : 'farmer',
          userName: profile.fullName || profile.userName || '',
          isUrdu,
          enableTts: true,
        }),
      });

      const data = await response.json();

      if (response.status === 503 || data.isServicePaused) {
        setServiceStatus({
          enabled: false,
          messageUrdu: t('AI Assistant service is temporarily paused for maintenance.'),
          messageEn: data.messageEn || 'AI Assistant service is temporarily paused for maintenance by the administrator.',
        });
        const pausedMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: isUrdu
            ? (t('AI service is temporarily paused by administrator.'))
            : (data.messageEn || '⚠️ AI service is temporarily paused by admin for scheduled maintenance.'),
          provider: isVet ? (t('Clinical Co-Pilot')) : (t('Sehat Assistant')),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        appendAssistantMessage(pausedMsg);
      } else if (response.ok && data.success) {
        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.reply,
          provider: isVet
            ? (t('Clinical Co-Pilot'))
            : (t('Sehat Assistant')),
          audioUrl: data.audioUrl,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        appendAssistantMessage(assistantMsg);
      } else {
        const fallbackMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: t('Sorry, could not connect to Sehat Assistant server right now. Please check your connection and try again.'),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        appendAssistantMessage(fallbackMsg);
      }
    } catch (err) {
      console.error('Send message error:', err);
      const errorMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: t('Network error. Please check your backend connection.'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      appendAssistantMessage(errorMsg);
    } finally {
      setLoading(false);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleVoiceToggle = async () => {
    if (!isRecording) {
      if (Platform.OS === 'android') {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            {
              title: t('Microphone Permission'),
              message: t('Microphone permission is required to send voice messages.'),
              buttonPositive: 'OK',
            }
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            Alert.alert(
              t('Permission Required'),
              t('Please allow microphone access to record voice.')
            );
            return;
          }
        } catch (permErr) {
          console.warn('Microphone permission error:', permErr);
        }
      }

      try {
        if (AudioModule && AudioModule.startRecording) {
          await AudioModule.startRecording();
        }
        setIsRecording(true);
      } catch (err) {
        console.warn('Microphone start recording error:', err);
        Alert.alert(
          t('Microphone Error'),
          t('Failed to start microphone recording.')
        );
      }
    } else {
      setIsRecording(false);
      let recordedPath = null;
      try {
        if (AudioModule && AudioModule.stopRecording) {
          const res = await AudioModule.stopRecording();
          recordedPath = res?.filePath;
        }
      } catch (e) {
        console.warn('Stop recording err:', e);
      }

      if (recordedPath) {
        setLoading(true);
        try {
          const formData = new FormData();
          formData.append('audio', {
            uri: `file://${recordedPath}`,
            type: 'audio/m4a',
            name: `voice_${Date.now()}.m4a`,
          });
          const scopedUserId = getScopedUserId(profile);
          if (scopedUserId) {
            formData.append('userId', scopedUserId);
          }
          formData.append('role', isVet ? 'vet' : 'farmer');
          formData.append('userName', profile.fullName || profile.userName || '');
          formData.append('isUrdu', isUrdu ? 'true' : 'false');
          formData.append('history', JSON.stringify(
            messages
              .filter((m) => m.id !== 'welcome-1' && m.id !== 'welcome-reset')
              .map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                content: m.content,
              }))
          ));

          const response = await tryFetch('/api/chat/voice', {
            method: 'POST',
            body: formData,
          });

          const data = await response.json();

          if (response.status === 503 || data.isServicePaused) {
            setServiceStatus({
              enabled: false,
              messageUrdu: t('AI Assistant service is temporarily paused.'),
              messageEn: data.messageEn || 'AI Assistant service is temporarily paused for maintenance.',
            });
            const pausedMsg = {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: isUrdu
                ? (t('AI service is temporarily paused.'))
                : (data.messageEn || '⚠️ AI service is paused for maintenance.'),
              provider: isVet ? (t('Clinical Co-Pilot')) : (t('Sehat Assistant')),
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            };
            setMessages((prev) => [...prev, pausedMsg]);
          } else if (response.ok && data.success) {
            const userMsg = {
              id: Date.now().toString(),
              role: 'user',
              content: data.transcript || (t('🎤 Voice message')),
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            };
            const assistantMsg = {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: data.reply,
              provider: isVet ? (t('Clinical Co-Pilot')) : (t('Sehat Assistant')),
              audioUrl: data.audioUrl,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            };
            setMessages((prev) => {
              const next = [...prev, userMsg, assistantMsg];
              setSessionAiMessages(profile.role, next);
              return next;
            });

            // Automatically play voice response of Sehat Assistant immediately
            if (data.audioUrl) {
              setTimeout(() => {
                handlePlayAudio(assistantMsg);
              }, 300);
            }
          } else {
            throw new Error(data.error || 'Voice transcription failed');
          }
        } catch (voiceErr) {
          console.warn('Voice API error:', voiceErr);
          Alert.alert(
            t('Voice Message Error'),
            t('Could not transcribe your voice message. Please speak clearly into the microphone and try again.')
          );
        } finally {
          setLoading(false);
        }
      } else {
        Alert.alert(
          t('Recording Error'),
          t('Recording was too short or could not be saved. Please tap the mic and speak.')
        );
      }
    }
  };

  const handleClearChat = () => {
    Alert.alert(
      t('Clear Chat'),
      t('Are you sure you want to clear chat history?'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Clear'),
          style: 'destructive',
          onPress: async () => {
            const userIsVet = profile.role === 'vet' || profile.role === 'veterinarian';
            const userName = profile.fullName || profile.userName || '';
            const greetingText = `Assalam-o-Alaikum ${userName || ''}! I am Sehat Assistant. How can I help your livestock today?`;
            const resetMsg = {
              id: 'welcome-reset',
              role: 'assistant',
              content: greetingText,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              provider: userIsVet
                ? (t('Clinical Co-Pilot'))
                : (t('Sehat Assistant')),
            };
            setMessages([resetMsg]);
            setSessionAiMessages(profile.role, [resetMsg]);

            try {
              const scopedUserId = getScopedUserId(profile);
              if (scopedUserId) {
                await tryFetch(`/api/chat/history?userId=${encodeURIComponent(scopedUserId)}`, {
                  method: 'DELETE',
                });
              }
            } catch (clearErr) {
              console.warn('Failed to delete history on server:', clearErr);
            }
          },
        },
      ]
    );
  };

  // Renders inline bold text and action links within a line
  const renderInlineSpans = (text, lineKey) => {
    const tokenRegex = /(\[[^\]]+\]\((?:app:|nav:|action:)[^)]+\)|\*\*[^*]+\*\*)/g;
    const parts = text.split(tokenRegex);

    return parts.map((part, spanIdx) => {
      if (!part) return null;

      // Inline action link: [Button Label](app:ScreenName)
      const linkMatch = part.match(/^\[([^\]]+)\]\((?:app:|nav:|action:)([^)]+)\)$/);
      if (linkMatch) {
        const [, label, screenName] = linkMatch;
        return (
          <TouchableOpacity
            key={`span-link-${lineKey}-${spanIdx}`}
            style={styles.inlineActionBtn}
            onPress={() => handleNavigate(screenName)}
            activeOpacity={0.8}
          >
            <Feather name="arrow-up-right" size={12} color="#FFFFFF" style={{ marginRight: 3 }} />
            <Text style={[styles.inlineActionText, isUrdu && { fontFamily: fonts.urduBold }]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      }

      // Bold span: **bold text**
      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        const boldContent = part.slice(2, -2);
        return (
          <Text
            key={`span-b-${lineKey}-${spanIdx}`}
            style={[
              { fontWeight: '700', color: colors.textPrimary },
              isUrdu && { fontFamily: fonts.urduBold },
            ]}
          >
            {boldContent}
          </Text>
        );
      }

      // Plain text span
      return (
        <Text
          key={`span-t-${lineKey}-${spanIdx}`}
          style={[
            styles.assistantMessageText,
            isUrdu && { fontFamily: fonts.urduRegular },
          ]}
        >
          {part}
        </Text>
      );
    });
  };

  // Parses raw message content into styled headers, list items, cards, and paragraphs
  const renderMessageContent = (item) => {
    const isUser = item.role === 'user';
    if (isUser) {
      return (
        <Text style={[styles.messageText, styles.userMessageText]}>
          {item.content}
        </Text>
      );
    }

    const lines = (item.content || '').split('\n');

    return (
      <View style={{ width: '100%' }}>
        {lines.map((line, lineIdx) => {
          const trimmed = line.trim();
          if (!trimmed) {
            return <View key={`spacer-${lineIdx}`} style={{ height: 4 }} />;
          }

          // 1. Standalone Action Card Button: [Label](app:ScreenName)
          const actionCardMatch = trimmed.match(/^\[([^\]]+)\]\((?:app:|nav:|action:)([^)]+)\)$/);
          if (actionCardMatch) {
            const [, label, screenName] = actionCardMatch;
            return (
              <TouchableOpacity
                key={`card-${lineIdx}`}
                style={styles.actionCardBtn}
                onPress={() => handleNavigate(screenName)}
                activeOpacity={0.8}
              >
                <View style={styles.actionCardLeft}>
                  <Feather name="external-link" size={15} color={colors.primary} />
                  <Text style={[styles.actionCardText, isUrdu && { fontFamily: fonts.urduBold }]}>
                    {label}
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.primary} />
              </TouchableOpacity>
            );
          }

          // 2. Markdown Headings: ###, ##, #
          if (trimmed.startsWith('#')) {
            const headingText = trimmed.replace(/^#+\s*/, '');
            return (
              <Text
                key={`h-${lineIdx}`}
                style={[
                  styles.markdownHeader,
                  isUrdu && { fontFamily: fonts.urduBold, textAlign: 'right' },
                ]}
              >
                {renderInlineSpans(headingText, lineIdx)}
              </Text>
            );
          }

          // 3. Bullet points: * or -
          if (/^[*•-]\s+/.test(trimmed)) {
            const bulletContent = trimmed.replace(/^[*•-]\s+/, '');
            return (
              <View key={`b-${lineIdx}`} style={styles.bulletRow}>
                <View style={styles.bulletDot} />
                <View style={styles.bulletTextContainer}>
                  <Text style={[styles.bulletText, isUrdu && { fontFamily: fonts.urduRegular }]}>
                    {renderInlineSpans(bulletContent, lineIdx)}
                  </Text>
                </View>
              </View>
            );
          }

          // 4. Numbered list: 1. , 2. 
          const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
          if (numberedMatch) {
            const [, num, numContent] = numberedMatch;
            return (
              <View key={`n-${lineIdx}`} style={styles.bulletRow}>
                <Text style={styles.bulletNumber}>{num}.</Text>
                <View style={styles.bulletTextContainer}>
                  <Text style={[styles.bulletText, isUrdu && { fontFamily: fonts.urduRegular }]}>
                    {renderInlineSpans(numContent, lineIdx)}
                  </Text>
                </View>
              </View>
            );
          }

          // 5. Regular paragraph line
          return (
            <View key={`p-${lineIdx}`} style={styles.paragraphBlock}>
              <Text
                style={[
                  styles.messageText,
                  styles.assistantMessageText,
                  isUrdu && { fontFamily: fonts.urduRegular, lineHeight: 24 },
                ]}
              >
                {renderInlineSpans(trimmed, lineIdx)}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const renderMessage = ({ item }) => {
    const isUser = item.role === 'user';
    return (
      <View
        style={[
          styles.messageRow,
          isUser ? styles.userMessageRow : styles.assistantMessageRow,
        ]}
      >
        {!isUser && (
          <View style={styles.assistantMiniAvatar}>
            <MaterialCommunityIcons name={isVet ? "doctor" : "cow"} size={16} color={colors.primary} />
          </View>
        )}

        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.assistantBubble,
          ]}
        >
          {renderMessageContent(item)}

          <View style={styles.bubbleFooter}>
            <Text
              style={[
                styles.messageTime,
                isUser ? styles.userMessageTime : styles.assistantMessageTime,
              ]}
            >
              {item.time}
            </Text>

            {!isUser && (
              <View style={styles.modelBadge}>
                <Text style={styles.modelBadgeText}>⚡ {t('Sehat Assistant')}</Text>
              </View>
            )}

            {!isUser && (
              <TouchableOpacity
                style={[
                  styles.audioPlayBtn,
                  playingMsgId === item.id && { backgroundColor: isDark ? 'rgba(5, 150, 105, 0.25)' : '#D1FAE5', borderColor: colors.primary },
                  loadingAudioId === item.id && { opacity: 0.7 }
                ]}
                onPress={() => handlePlayAudio(item)}
                activeOpacity={0.8}
                disabled={loadingAudioId === item.id}
              >
                {loadingAudioId === item.id ? (
                  <ActivityIndicator size="small" color={colors.primary} style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <Feather
                    name={playingMsgId === item.id ? "square" : "volume-2"}
                    size={12}
                    color={colors.primary}
                  />
                )}
                <Text style={styles.audioPlayText}>
                  {loadingAudioId === item.id
                    ? (t('Loading...'))
                    : playingMsgId === item.id
                      ? (t('Stop'))
                      : (t('Listen'))}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  const activeSuggestions = isVet
    ? (isUrdu ? VET_SUGGESTIONS.ur : VET_SUGGESTIONS.en)
    : (isUrdu ? FARMER_SUGGESTIONS.ur : FARMER_SUGGESTIONS.en);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={isDark ? colors.headerBackground : colors.primary} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="arrow-left" size={22} color="#FFF" />
          </TouchableOpacity>

          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <MaterialCommunityIcons
                name={isVet ? "doctor" : "stethoscope"}
                size={24}
                color={colors.primary}
              />
            </View>
            <View style={[styles.onlineBadge, !serviceStatus.enabled && { backgroundColor: '#EF4444' }]} />
          </View>

          <View style={styles.headerInfo}>
            <Text style={[styles.headerTitle, isUrdu && { fontFamily: fonts.urduBold }]}>
              {isVet
                ? (t('Clinical Co-Pilot'))
                : (t('Sehat Assistant'))}
            </Text>
            <Text style={styles.headerSub}>
              {!serviceStatus.enabled
                ? (t('Maintenance Mode'))
                : isVet
                  ? (t('Clinical Decision Support • Online'))
                  : (t('Livestock Health AI • Online'))}
            </Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={handleClearChat}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="trash-2" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Admin Service Paused Notice */}
      {!serviceStatus.enabled && (
        <View style={{
          marginHorizontal: 16,
          marginTop: 10,
          padding: 12,
          backgroundColor: '#FEF2F2',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#FCA5A5',
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.05,
          shadowRadius: 3,
          elevation: 2,
        }}>
          <Feather name="alert-octagon" size={24} color="#DC2626" style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: '#991B1B', fontSize: 13, fontFamily: isUrdu ? fonts.urduBold : undefined }}>
              {t('Service Temporarily Paused')}
            </Text>
            <Text style={{ color: '#B91C1C', fontSize: 11, marginTop: 2, fontFamily: isUrdu ? fonts.urduRegular : undefined }}>
              {isUrdu
                ? (t('AI Assistant service is temporarily paused for maintenance.'))
                : (serviceStatus.messageEn || 'AI Assistant service has been temporarily paused for maintenance by administrator.')}
            </Text>
          </View>
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              {/* Medical Disclaimer Banner */}
              <View style={styles.disclaimerBanner}>
                <Feather name="alert-triangle" size={16} color="#D97706" />
                <Text style={[styles.disclaimerText, isUrdu && { fontFamily: fonts.urduRegular }]}>
                  {isVet
                    ? (t('This system provides clinical reference and decision support. Final diagnosis rests on your examination.'))
                    : (t('This AI provides instant first-aid guidance. In emergencies, consult a certified veterinarian.'))}
                </Text>
              </View>

              {/* Quick suggestions */}
              {messages.length <= 1 && serviceStatus.enabled && (
                <View style={styles.suggestionsContainer}>
                  <Text style={styles.suggestionsTitle}>
                    {t('Suggested Questions')}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.suggestionsScroll}
                  >
                    {activeSuggestions.map((sug) => (
                      <TouchableOpacity
                        key={sug.id}
                        style={styles.suggestionChip}
                        onPress={() => handleSend(sug.title)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.suggestionChipText, isUrdu && { fontFamily: fonts.urduRegular }]}>
                          {sug.title}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </>
          }
          ListFooterComponent={
            loading ? (
              <View style={styles.typingIndicatorRow}>
                <View style={styles.assistantMiniAvatar}>
                  <MaterialCommunityIcons name={isVet ? "doctor" : "cow"} size={16} color={colors.primary} />
                </View>
                <View style={styles.typingBubble}>
                  <View style={styles.typingDot} />
                  <View style={[styles.typingDot, { opacity: 0.7 }]} />
                  <View style={[styles.typingDot, { opacity: 0.4 }]} />
                  <Text style={[styles.typingText, isUrdu && { fontFamily: fonts.urduRegular }]}>
                    {t('Assistant is preparing response...')}
                  </Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Input Bar */}
        <View style={[
          styles.inputBarContainer,
          { paddingBottom: Math.max(insets.bottom, 12) + (Platform.OS === 'android' ? 8 : 4) },
          !serviceStatus.enabled && { opacity: 0.7 }
        ]}>
          {isRecording && (
            <View style={styles.recordingOverlay}>
              <View style={styles.recordingIndicator}>
                <Animated.View style={[styles.recordingDot, { transform: [{ scale: pulseAnim }] }]} />
                <Text style={styles.recordingText}>
                  {`Listening... 00:0${recordingSeconds}`}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.recordingCancelBtn}
                onPress={() => setIsRecording(false)}
              >
                <Text style={styles.recordingCancelText}>{t('Cancel')}</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.inputRow}>
            <TextInput
              style={[
                styles.textInput,
                isUrdu && { fontFamily: fonts.urduRegular, textAlign: 'right' },
                !serviceStatus.enabled && { backgroundColor: isDark ? (colors.surfaceAlt || '#1E293B') : '#F1F5F9' },
              ]}
              placeholder={
                !serviceStatus.enabled
                  ? (t('Service temporarily paused by admin...'))
                  : isVet
                    ? (t('Ask clinical reference, dosage, diagnosis...'))
                    : (t('Ask Sehat Assistant a question...'))
              }
              placeholderTextColor={colors.inputPlaceholder}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
              editable={serviceStatus.enabled && !loading}
            />

            <TouchableOpacity
              style={[
                styles.iconBtn,
                styles.micBtn,
                isRecording && styles.micBtnRecording,
                !serviceStatus.enabled && { opacity: 0.4 },
              ]}
              onPress={handleVoiceToggle}
              activeOpacity={0.8}
              disabled={!serviceStatus.enabled || loading}
            >
              <Feather
                name={isRecording ? 'square' : 'mic'}
                size={20}
                color={isRecording ? '#EF4444' : colors.primary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.iconBtn,
                styles.sendBtn,
                (!inputText.trim() || loading || !serviceStatus.enabled) && styles.sendBtnDisabled,
              ]}
              onPress={() => handleSend()}
              disabled={!inputText.trim() || loading || !serviceStatus.enabled}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Feather name="send" size={18} color="#FFF" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
