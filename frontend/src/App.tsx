import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { PreferencesProvider } from './context/PreferencesContext'
import { ToastProvider } from './context/ToastContext'
import { LandingPage } from './pages/LandingPage'
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages'
import { DashboardPage } from './pages/DashboardPage'
import { LiveTranslatorPage } from './pages/LiveTranslatorPage'
import { TextToSignPage } from './pages/TextToSignPage'
import { VoiceToTextPage } from './pages/VoiceToTextPage'
import { DictionaryPage } from './pages/DictionaryPage'
import { HistoryPage } from './pages/HistoryPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PreferencesProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/live" element={<LiveTranslatorPage />} />
              <Route path="/text-to-sign" element={<TextToSignPage />} />
              <Route path="/voice-to-text" element={<VoiceToTextPage />} />
              <Route path="/dictionary" element={<DictionaryPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ToastProvider>
        </PreferencesProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
