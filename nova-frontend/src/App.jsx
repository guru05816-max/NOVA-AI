import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isLoggedIn } from './api/client';
import { applyTheme, getTheme } from './utils/theme';
import Toaster from './components/Toast';
import AppShell from './components/AppShell';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import Summarizer from './pages/Summarizer';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import WritingAssistant from './pages/WritingAssistant';
import PromptLibrary from './pages/PromptLibrary';
import ChatHistory from './pages/ChatHistory';
import Documents from './pages/Documents';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import './styles/tokens.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/landing.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/chat.css';
import './styles/tools.css';

function RequireAuth({ children }) {
  return isLoggedIn() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  applyTheme(getTheme());
  return (
    <BrowserRouter>
      <Toaster />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/summarizer" element={<Summarizer />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/resume" element={<ResumeAnalyzer />} />
          <Route path="/writing" element={<WritingAssistant />} />
          <Route path="/prompts" element={<PromptLibrary />} />
          <Route path="/history" element={<ChatHistory />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
