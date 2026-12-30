import { Vibration } from "react-native";
import * as Haptics from "expo-haptics";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import type { Settings } from "../types/kairos";

export interface AmbientPreset {
  id: Settings["offlineSoundId"];
  label: string;
  icon: string;
  /** Lightweight on-demand stream URL so APK stays under 25 MB */
  url: string | null;
}

export const AMBIENT_PRESETS: AmbientPreset[] = [
  { id: "none", label: "Silence", icon: "🔇", url: null },
  {
    id: "rain",
    label: "Rain",
    icon: "🌧️",
    url: "https://cdn.pixabay.com/audio/2022/05/13/audio_257112ce99.mp3",
  },
  {
    id: "forest",
    label: "Forest",
    icon: "🌲",
    url: "https://cdn.pixabay.com/audio/2021/08/09/audio_dc39bde808.mp3",
  },
  {
    id: "cafe",
    label: "Cafe",
    icon: "☕",
    url: "https://cdn.pixabay.com/audio/2022/03/10/audio_c8c8a73467.mp3",
  },
  {
    id: "brown",
    label: "Deep Calm",
    icon: "🌊",
    url: "https://cdn.pixabay.com/audio/2022/03/15/audio_8cb749d484.mp3",
  },
];

let activePlayer: AudioPlayer | null = null;
let currentTrackId: string | null = null;

export async function configureAudioSession(): Promise<void> {
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "duckOthers",
    });
  } catch (err) {
    console.warn("Audio session config warning:", err);
  }
}

export async function playAmbientSound(
  soundId: Settings["offlineSoundId"],
  volumePercent: number
): Promise<void> {
  const preset = AMBIENT_PRESETS.find((p) => p.id === soundId);
  if (!preset || !preset.url) {
    stopAmbientSound();
    return;
  }

  try {
    await configureAudioSession();
    if (activePlayer && currentTrackId === soundId) {
      activePlayer.volume = Math.max(0, Math.min(1, volumePercent / 100));
      activePlayer.play();
      return;
    }

    stopAmbientSound();
    const player = createAudioPlayer({ uri: preset.url });
    player.loop = true;
    player.volume = Math.max(0, Math.min(1, volumePercent / 100));
    player.play();
    activePlayer = player;
    currentTrackId = soundId;
  } catch (err) {
    console.warn("Ambient audio playback failed:", err);
  }
}

export function setAmbientVolume(volumePercent: number): void {
  if (activePlayer) {
    activePlayer.volume = Math.max(0, Math.min(1, volumePercent / 100));
  }
}

export function pauseAmbientSound(): void {
  try {
    activePlayer?.pause();
  } catch {
    // ignore
  }
}

export function stopAmbientSound(): void {
  try {
    if (activePlayer) {
      activePlayer.pause();
      activePlayer.remove();
    }
  } catch {
    // ignore
  } finally {
    activePlayer = null;
    currentTrackId = null;
  }
}

export function triggerTapHaptic(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function triggerStartHaptic(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function triggerCompletionFeedback(enableSound: boolean): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {}
  );
  if (enableSound) {
    Vibration.vibrate([0, 280, 140, 280]);
  }
}
