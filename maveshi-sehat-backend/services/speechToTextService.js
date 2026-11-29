const fs = require('fs');
const path = require('path');
const OpenAI = require('openai');
const Groq = require('groq-sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const GEMINI_STT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3-flash-preview'
];

/**
 * Maps file extension to standard audio MIME type
 */
const getAudioMimeType = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.m4a':
    case '.mp4':
    case '.aac':
      return 'audio/mp4';
    case '.mp3':
      return 'audio/mp3';
    case '.wav':
      return 'audio/wav';
    case '.ogg':
      return 'audio/ogg';
    case '.flac':
      return 'audio/flac';
    default:
      return 'audio/mp4';
  }
};

/**
 * Transcribes audio file to text using Gemini Multimodal Audio (Primary),
 * with graceful fallback to OpenAI Whisper and Groq Whisper.
 *
 * @param {string} audioFilePath - Local path of the recorded audio file (m4a, mp3, wav, etc.)
 * @returns {Promise<{ transcript: string, language?: string }>}
 */
const transcribeAudio = async (audioFilePath) => {
  if (!fs.existsSync(audioFilePath)) {
    throw new Error(`Audio file does not exist at: ${audioFilePath}`);
  }

  // 1. Primary: Gemini Multimodal Audio Transcription
  if (process.env.GEMINI_API_KEY) {
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const audioBuffer = fs.readFileSync(audioFilePath);
      const audioBase64 = audioBuffer.toString('base64');
      const mimeType = getAudioMimeType(audioFilePath);

      const prompt = `You are a high-accuracy speech-to-text transcriber for Pakistani livestock farmers and veterinary doctors.
Accurately transcribe the spoken words in this audio verbatim.
Rules:
1. Return ONLY the transcribed text in the language spoken (Urdu in Nastaleeq, Roman Urdu, English, Punjabi, etc.).
2. Do not translate, do not summarize, and do not answer the question.
3. Do not add quotes, markdown formatting, prefixes like "Transcription:", or explanations.
4. If the speaker mentions animals (e.g. گائے, بھینس, بچھڑا, بکری, cow, buffalo), symptoms, or diseases (e.g. منہ کھر / FMD, ساڑو / Mastitis, گل گھوٹو / HS, بخار), preserve the accurate veterinary terminology.`;

      for (const modelName of GEMINI_STT_MODELS) {
        try {
          const model = genAI.getGenerativeModel({ model: modelName });
          const response = await model.generateContent([
            {
              inlineData: {
                mimeType,
                data: audioBase64
              }
            },
            prompt
          ]);

          const rawText = response?.response?.text?.();
          if (rawText && rawText.trim().length > 0) {
            let transcript = rawText.trim();
            // Strip any accidental transcription labels or quotes
            transcript = transcript.replace(/^(transcription|transcript)\s*:\s*/i, '');
            transcript = transcript.replace(/^["'“”‘’]|["'“”‘’]$/g, '').trim();

            if (transcript && !/^\[?(silence|inaudible|no speech|noise|unintelligible)\]?$/i.test(transcript)) {
              console.log(`🎤 Gemini Audio STT success [${modelName}]:`, transcript);
              return { transcript };
            }
          }
        } catch (modelErr) {
          console.warn(`Gemini STT model [${modelName}] failed:`, modelErr.message);
        }
      }
    } catch (geminiErr) {
      console.warn('Gemini Audio STT failed, falling back to OpenAI Whisper:', geminiErr.message);
    }
  }

  // 2. Fallback: OpenAI Whisper (if credits available)
  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const fileStream = fs.createReadStream(audioFilePath);
      const transcription = await openai.audio.transcriptions.create({
        file: fileStream,
        model: 'whisper-1',
        prompt: 'مویشی، گائے، بھینس، بکری، مویشی صحت، ڈاکٹر، Livestock dairy farming query in Urdu or English',
      });

      if (transcription && transcription.text && transcription.text.trim().length > 0) {
        console.log('🎤 OpenAI Whisper transcription success:', transcription.text);
        return {
          transcript: transcription.text.trim(),
        };
      }
    } catch (openAiErr) {
      console.warn('OpenAI Whisper STT failed, falling back to Groq Whisper:', openAiErr.message);
    }
  }

  // 3. Fallback: Groq Whisper
  if (process.env.GROQ_API_KEY) {
    try {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
      const transcription = await groq.audio.transcriptions.create({
        file: fs.createReadStream(audioFilePath),
        model: 'whisper-large-v3-turbo',
        prompt: 'مویشی، گائے، بھینس، بکری، بیماریاں، مویشی صحت، Livestock dairy farming query in Urdu or English',
        response_format: 'json',
      });

      if (transcription && transcription.text && transcription.text.trim().length > 0) {
        console.log('🎤 Groq Whisper transcription success:', transcription.text);
        return {
          transcript: transcription.text.trim(),
        };
      }
    } catch (groqErr) {
      console.warn('Groq Whisper STT also failed:', groqErr.message);
    }
  }

  throw new Error('All speech transcription services failed. Please check microphone or try again.');
};

module.exports = { transcribeAudio };
