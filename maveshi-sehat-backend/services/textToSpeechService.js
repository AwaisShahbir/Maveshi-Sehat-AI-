const fs = require('fs');
const path = require('path');
const os = require('os');
const googleTTS = require('google-tts-api');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

/**
 * Detects whether the text is primarily Urdu script or English/Latin
 */
const isUrduScript = (text) => {
  return /[\u0600-\u06FF]/.test(text);
};

const MALE_VOICES = {
  ur: ['ur-PK-AsadNeural', 'ur-IN-SalmanNeural'],
  en: ['en-US-GuyNeural', 'en-US-ChristopherNeural', 'en-IN-PrabhatNeural']
};

/**
 * Synthesizes speech using Microsoft Edge Neural TTS with high-quality Male voices.
 * - Urdu: ur-PK-AsadNeural (Natural Pakistani Urdu Male Voice) -> ur-IN-SalmanNeural
 * - English: en-US-GuyNeural (Professional Male Voice) -> en-US-ChristopherNeural
 */
const synthesizeWithEdgeTTS = async (text, lang) => {
  const isUrdu = lang === 'ur' || isUrduScript(text);
  const voiceList = isUrdu ? MALE_VOICES.ur : MALE_VOICES.en;

  for (const voice of voiceList) {
    const tts = new MsEdgeTTS();
    const tempDir = path.join(os.tmpdir(), `edge_tts_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`);
    fs.mkdirSync(tempDir, { recursive: true });

    try {
      await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      await tts.toFile(tempDir, text);
      const audioFilePath = path.join(tempDir, 'audio.mp3');
      if (fs.existsSync(audioFilePath)) {
        const audioBuffer = fs.readFileSync(audioFilePath);
        if (audioBuffer && audioBuffer.length > 0) {
          console.log(`🔊 Male TTS generated successfully via Edge Neural [${voice}]`);
          return {
            audioBuffer,
            format: 'audio/mp3',
            languageCode: isUrdu ? 'ur' : 'en',
          };
        }
      }
    } catch (voiceErr) {
      console.warn(`Edge TTS voice [${voice}] warning:`, voiceErr.message);
    } finally {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (_) {}
    }
  }

  throw new Error('All Edge Neural male voices failed');
};

/**
 * Converts text into spoken audio buffer using a Male voice persona.
 * 1. Microsoft Edge Neural Male TTS (Primary - Zero API key needed, high-definition male voice)
 * 2. Google TTS (Fallback - Emergency fallback)
 *
 * @param {string} text - Text to synthesize into speech
 * @param {string} forcedLanguage - Optional language code ('ur' | 'en')
 * @returns {Promise<{ audioBuffer: Buffer, format: string, languageCode: string }>}
 */
const synthesizeSpeech = async (text, forcedLanguage = null) => {
  const isUrdu = isUrduScript(text);
  const lang = forcedLanguage || (isUrdu ? 'ur' : 'en');

  // Clean markdown asterisks, hashes, and formatting tags for clean voice output
  const cleanedText = text
    .replace(/[*#_~`]/g, '')
    .replace(/\n+/g, ' ')
    .trim();

  if (!cleanedText) {
    throw new Error('Empty text provided for speech synthesis');
  }

  // 1. Primary: Microsoft Edge Neural TTS (Natural Male voice in Urdu & English)
  try {
    const result = await synthesizeWithEdgeTTS(cleanedText, lang);
    if (result && result.audioBuffer && result.audioBuffer.length > 0) {
      return result;
    }
  } catch (edgeErr) {
    console.warn('Edge Neural Male TTS failed, falling back to Google TTS:', edgeErr.message);
  }

  // 2. Fallback: Free Google TTS Engine
  try {
    if (cleanedText.length <= 200) {
      const base64 = await googleTTS.getAudioBase64(cleanedText, {
        lang,
        slow: false,
        host: 'https://translate.google.com',
        timeout: 10000,
      });
      return {
        audioBuffer: Buffer.from(base64, 'base64'),
        format: 'audio/mp3',
        languageCode: lang,
      };
    }

    const results = await googleTTS.getAllAudioBase64(cleanedText, {
      lang,
      slow: false,
      host: 'https://translate.google.com',
      timeout: 15000,
      splitPunct: '.,!?;:۔',
    });

    const buffers = results.map(item => Buffer.from(item.base64, 'base64'));
    const combinedBuffer = Buffer.concat(buffers);

    return {
      audioBuffer: combinedBuffer,
      format: 'audio/mp3',
      languageCode: lang,
    };
  } catch (err) {
    console.error('All TTS synthesis engines failed:', err.message);
    throw new Error('TTS synthesis failed: ' + err.message);
  }
};

module.exports = { synthesizeSpeech, isUrduScript };
