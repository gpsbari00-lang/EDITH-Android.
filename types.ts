export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
  OFFLINE = 'OFFLINE'
}

export interface EdithState {
  connectionState: ConnectionState;
  isListening: boolean;
  isSpeaking: boolean;
  lastTranscript: string;
  volume: number;
}

export interface Contact {
  name: string;
  number: string;
}

// Simple mock for contacts since we can't access Android contacts directly in web
export const MOCK_CONTACTS: Contact[] = [
  { name: 'Mom', number: '1234567890' },
  { name: 'Dad', number: '0987654321' },
  { name: 'Emergency', number: '911' },
];