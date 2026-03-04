import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import ControlTerminal from './pages/ControlTerminal';
import Admin from './pages/Admin';
import TemplateEditor from './pages/TemplateEditor';
import Login from './pages/Login';
import AiEducation from './pages/AiEducation';
import CommunityTemplate from './pages/CommunityTemplate';
import RequireAuth from './components/RequireAuth';
import { clearToken, setToken } from './lib/auth';
import './index.css';

export default function App() {
  // 应用入口立即尝试从 URL 提取 token（UC 登录回调场景）
  useEffect(() => {
    clearToken();
    // 设置开发环境 Cookie (用于本地调试)
    const cookieName = '_SKILLBOX_SID_DEV';
    const cookieValue = 'v1%3A849croPyxyy0tKLSbAQ%2F82FYnaSNJ%2BCT4KuLUo4JvWBH9ga0xop2WjV5bRdv6JeZjgtHbOQgFTeb3jF%2BJV1E7Qj0K7BMwNRNLOxqGOrcgEMkDEGy5F1PGwI%40sNPN6KxRPY6aLkRWe';
    document.cookie = `${cookieName}=${cookieValue}; path=/`;
    // setToken(cookieValue);
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard/overview" replace />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/dashboard/:tab"
          element={
            <RequireAuth>
              <ControlTerminal />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <Admin />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/template/:id"
          element={
            <RequireAuth>
              <TemplateEditor />
            </RequireAuth>
          }
        />
        <Route path="/ai-education" element={<AiEducation />} />
        <Route
          path="/community/:id"
          element={
            <RequireAuth>
              <CommunityTemplate />
            </RequireAuth>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
