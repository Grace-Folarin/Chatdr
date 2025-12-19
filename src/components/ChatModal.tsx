'use client';

import { useState, useEffect, useRef } from 'react';
import styles from './ChatModal.module.scss';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: number;
}

interface Prognosis {
  prognosis: string;
  cause: string;
  symptoms: string;
  key_risk_factors: string;
  recommended_actions: string;
  confidence_score: number;
}

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STORAGE_KEY = 'chatdr_symptoms_chat';

export default function ChatModal({ isOpen, onClose }: ChatModalProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load messages from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setMessages(parsed);
      } catch (e) {
        console.error('Failed to parse stored messages', e);
      }
    }
  }, []);

  // Save messages to sessionStorage whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const getGuestToken = async (): Promise<string> => {
    const rawBase = process.env.NEXT_PUBLIC_BASE_URL || '';
    const baseUrl = rawBase.endsWith('/') ? rawBase.slice(0, -1) : rawBase;
    const url = `${baseUrl}/auth/guest-token`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
    } catch (networkErr) {
      console.error('Network error requesting guest token:', networkErr);
      throw new Error('Failed to get guest token');
    }

    if (!response.ok) {
      const status = response.status;
      const statusText = response.statusText;
      const bodyText = await response.text();
      let parsed: any = {};
      try { parsed = JSON.parse(bodyText); } catch { /* ignore parse errors */ }
      console.error('Token API Error:', { status, statusText, body: parsed || bodyText });
      throw new Error('Failed to get guest token');
    }

    let data: any = {};
    try {
      data = await response.json();
    } catch (parseErr) {
      console.error('Failed to parse token JSON:', parseErr);
      throw new Error('Failed to get guest token');
    }
    return data.token || data.data?.token || data.access_token || data.accessToken;
  };

  const analyzeSymptoms = async (symptoms: string[], token: string) => {
    const rawBase = process.env.NEXT_PUBLIC_BASE_URL || '';
    const baseUrl = rawBase.endsWith('/') ? rawBase.slice(0, -1) : rawBase;
    const url = `${baseUrl}/symptoms-checker/analyze`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          symptoms,
        }),
        mode: 'cors',
      });
    } catch (networkErr) {
      console.error('Network error analyzing symptoms:', networkErr);
      throw new Error('Failed to analyze symptoms');
    }

    if (!response.ok) {
      const status = response.status;
      const statusText = response.statusText;
      const bodyText = await response.text();
      let parsed: any = {};
      try { parsed = JSON.parse(bodyText); } catch { /* ignore parse errors */ }
      console.error('Analyze API Error:', { status, statusText, body: parsed || bodyText });
      throw new Error('Failed to analyze symptoms');
    }

    let result: any = {};
    try {
      result = await response.json();
    } catch (parseErr) {
      console.error('Failed to parse analyze JSON:', parseErr);
      throw new Error('Failed to analyze symptoms');
    }
    console.log('Analyze response:', result);
    return result;
  };

  const formatAIResponse = (data: any): string => {
    try {
      // Extract prognoses from the API response
      const prognoses: Prognosis[] = data.data?.prognoses || [];
      
      if (prognoses.length === 0) {
        return "I couldn't analyze the symptoms. Please try describing them in more detail.";
      }

      let formattedResponse = "Based on your symptoms, here are the possible conditions:\n\n";
      
      prognoses.forEach((prog: Prognosis, index: number) => {
        formattedResponse += `${index + 1}. **${prog.prognosis}**\n`;
        formattedResponse += `   Confidence: ${(prog.confidence_score * 100).toFixed(0)}%\n`;
        formattedResponse += `   Cause: ${prog.cause}\n`;
        formattedResponse += `   Symptoms: ${prog.symptoms}\n`;
        formattedResponse += `   Risk Factors: ${prog.key_risk_factors}\n`;
        formattedResponse += `   Recommended Actions: ${prog.recommended_actions}\n\n`;
      });

      formattedResponse += "\n⚠️ *Please note: This is an AI-based analysis and should not replace professional medical advice. Consult a healthcare provider for accurate diagnosis.*";

      return formattedResponse;
    } catch (e) {
      return "I received a response but couldn't format it properly. Please try again.";
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue.trim(),
      isUser: true,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Send the entire input as a single symptom description
      const symptomsPayload = [inputValue.trim()];

      // Get guest token
      const token = await getGuestToken();
      console.log('Got token, analyzing symptoms...');

      // Analyze symptoms
      const result = await analyzeSymptoms(symptomsPayload, token);

      // Format and display AI response
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: formatAIResponse(result),
        isUser: false,
        timestamp: Date.now(),
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Full error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: error instanceof Error && error.message.includes('token') 
          ? "Unable to connect to the server. Please check your internet connection and try again."
          : "Sorry, I encountered an error analyzing your symptoms. Please try again.",
        isUser: false,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Check Symptoms</h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className={styles.messagesContainer}>
          {messages.length === 0 && (
            <div className={styles.emptyState}>
              <p>👋 Hi! Describe your symptoms and I'll help analyze them.</p>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`${styles.message} ${message.isUser ? styles.userMessage : styles.aiMessage}`}
            >
              <div className={styles.messageContent}>
                {message.text.split('\n').map((line, i) => {
                  // Handle bold text with **
                  const parts = line.split(/(\*\*.*?\*\*)/g);
                  return (
                    <p key={i}>
                      {parts.map((part, j) => {
                        if (part.startsWith('**') && part.endsWith('**')) {
                          return <strong key={j}>{part.slice(2, -2)}</strong>;
                        }
                        return part;
                      })}
                    </p>
                  );
                })}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className={`${styles.message} ${styles.aiMessage}`}>
              <div className={styles.messageContent}>
                <div className={styles.thinking}>
                  <span className={styles.dot}></span>
                  <span className={styles.dot}></span>
                  <span className={styles.dot}></span>
                  <span className={styles.thinkingText}>Analyzing symptoms...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className={styles.inputContainer}>
          <input
            type="text"
            placeholder="Describe your symptoms..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            className={styles.input}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading}
            className={styles.sendBtn}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
