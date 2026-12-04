export type ModeId =
  | 'read-aloud'
  | 'translate'
  | 'keyboard-fix'
  | 'code-file'
  | 'bg-remove';

export interface ModeMeta {
  id: ModeId;
  index: string;
  label: string;
  title: string;
  subtitle: string;
}

export const MODES: ModeMeta[] = [
  {
    id: 'read-aloud',
    index: '01',
    label: 'Read Aloud',
    title: 'Voice Reader',
    subtitle: 'Type or paste text to hear it spoken aloud with live voice, speed, and pitch control.',
  },
  {
    id: 'translate',
    index: '02',
    label: 'Translate',
    title: '56-Language Translator',
    subtitle: 'Translate text across 56 world languages with instant playback and offline dictionary fallback.',
  },
  {
    id: 'keyboard-fix',
    index: '03',
    label: 'Key Repair',
    title: 'Wrong Keyboard Fixer',
    subtitle: 'Repair text typed on the wrong keyboard layout — like turning اثغ back into hey instantly.',
  },
  {
    id: 'code-file',
    index: '04',
    label: 'Code to File',
    title: 'Code File Exporter',
    subtitle: 'Paste any code snippet, detect its language or choose any custom extension, and save it as a file.',
  },
  {
    id: 'bg-remove',
    index: '05',
    label: 'Cutout',
    title: 'Local Background Remover',
    subtitle: 'Remove image backgrounds completely on-device using perceptual CIE-Lab segmentation — no AI or API.',
  },
];
