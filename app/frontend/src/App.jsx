import { useEffect, useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [auth, setAuth] = useState({ token: '', user: null });
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [taskForm, setTaskForm] = useState({ operation: 'uppercase', input: 'hello world' });
  const [tasks, setTasks] = useState([]);
  const [toast, setToast] = useState({ text: '', kind: 'success' });
  const [view, setView] = useState('login');
  const [errors, setErrors] = useState({ name: '', email: '', password: '', taskInput: '' });

  const api = axios.create({ baseURL: API_URL });

  useEffect(() => {
    const stored = localStorage.getItem('auth');
    if (stored) {
      const parsed = JSON.parse(stored);
      setAuth(parsed);
      api.defaults.headers.common.Authorization = `Bearer ${parsed.token}`;
      loadTasks(parsed.token);
    }
  }, []);

  useEffect(() => {
    if (!auth.token) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      loadTasks(auth.token);
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, [auth.token]);

  useEffect(() => {
    if (!toast.text) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setToast({ text: '', kind: 'success' });
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [toast.text]);

  const loadTasks = async (token) => {
    try {
      const response = await api.get('/api/tasks', { headers: { Authorization: `Bearer ${token}` } });
      setTasks(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  const saveAuth = (token, user) => {
    const payload = { token, user };
    localStorage.setItem('auth', JSON.stringify(payload));
    setAuth(payload);
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  };

  const showToast = (text, kind = 'success') => {
    setToast({ text, kind });
  };

  const clearAuth = () => {
    localStorage.removeItem('auth');
    delete api.defaults.headers.common.Authorization;
    setAuth({ token: '', user: null });
    setTasks([]);
    setToast({ text: '', kind: 'success' });
    setErrors({ name: '', email: '', password: '', taskInput: '' });
    setView('login');
    setForm({ name: '', email: '', password: '' });
    showToast('Logged out successfully', 'info');
  };

  const validateField = (field, value) => {
    if (field === 'name' && !value.trim()) return 'Name is required';
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Please enter a valid email';
    if (field === 'password' && value.length < 4) return 'Password must be at least 4 characters';
    if (field === 'taskInput' && !value.trim()) return 'Task input is required';
    return '';
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
  };

  const handleTaskInputChange = (value) => {
    setTaskForm((prev) => ({ ...prev, input: value }));
    setErrors((prev) => ({ ...prev, taskInput: validateField('taskInput', value) }));
  };

  const register = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: validateField('name', form.name),
      email: validateField('email', form.email),
      password: validateField('password', form.password),
      taskInput: '',
    };
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.email || nextErrors.password) {
      showToast('Please fix the highlighted errors.', 'error');
      return;
    }
    try {
      await api.post('/api/auth/register', form);
      showToast('Registered successfully. Please login.', 'success');
      setView('login');
      setForm({ name: '', email: '', password: '' });
      setErrors({ name: '', email: '', password: '', taskInput: '' });
    } catch (error) {
      showToast(error.response?.data?.message || 'Registration failed', 'error');
    }
  };

  const login = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: '',
      email: validateField('email', form.email),
      password: validateField('password', form.password),
      taskInput: '',
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      showToast('Please fix the highlighted errors.', 'error');
      return;
    }
    try {
      const response = await api.post('/api/auth/login', { email: form.email, password: form.password });
      saveAuth(response.data.token, response.data.user);
      showToast('Logged in successfully', 'success');
      loadTasks(response.data.token);
    } catch (error) {
      showToast(error.response?.data?.message || 'Login failed', 'error');
    }
  };

  const resetForm = () => {
    setForm({ name: '', email: '', password: '' });
    setErrors({ name: '', email: '', password: '', taskInput: '' });
    setToast({ text: '', kind: 'success' });
  };

  const createTask = async (e) => {
    e.preventDefault();
    const taskError = validateField('taskInput', taskForm.input);
    setErrors((prev) => ({ ...prev, taskInput: taskError }));
    if (taskError) {
      showToast('Please enter task input.', 'error');
      return;
    }
    try {
      await api.post('/api/tasks', taskForm, { headers: { Authorization: `Bearer ${auth.token}` } });
      showToast('Task queued. Waiting for worker...', 'success');
      await loadTasks(auth.token);
    } catch (error) {
      showToast(error.response?.data?.message || 'Task creation failed', 'error');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #eef4ff 0%, #fdf2f8 100%)', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
            <h1 style={{ margin: 0, color: '#1e3a8a', fontSize: 32 }}>AI Task Processing Platform</h1>
            <p style={{ margin: '6px 0 0', color: '#475569' }}>Submit tasks, track execution, and review your results.</p>
          </div>
          {auth.token && (
            <button
              type="button"
              onClick={clearAuth}
              style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 999, padding: '10px 16px', cursor: 'pointer', fontWeight: 600, boxShadow: '0 4px 10px rgba(239,68,68,0.25)', transition: 'transform 0.18s ease, boxShadow 0.18s ease' }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 16px rgba(239,68,68,0.3)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 10px rgba(239,68,68,0.25)'; }}
            >
              Logout
            </button>
          )}
        </div>

        {toast.text && (
          <div style={{ position: 'fixed', top: 18, right: 18, zIndex: 1000, minWidth: 240, maxWidth: 320, padding: '12px 14px', borderRadius: 14, background: toast.kind === 'error' ? '#fef2f2' : '#ecfeff', color: toast.kind === 'error' ? '#dc2626' : '#0f766e', border: `1px solid ${toast.kind === 'error' ? '#fecaca' : '#99f6e4'}`, fontWeight: 700, boxShadow: '0 14px 35px rgba(15, 23, 42, 0.16)' }}>
            {toast.text}
          </div>
        )}

        {!auth.token ? (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: '100%', maxWidth: 460, background: 'rgba(255,255,255,0.93)', borderRadius: 24, padding: 28, boxShadow: '0 18px 45px rgba(15, 23, 42, 0.12)', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
                <button onClick={() => { setView('login'); resetForm(); }} type="button" style={{ flex: '1 1 160px', padding: '10px 12px', borderRadius: 999, border: 'none', cursor: 'pointer', fontWeight: 700, background: view === 'login' ? '#2563eb' : '#e2e8f0', color: view === 'login' ? 'white' : '#334155', transition: 'transform 0.18s ease, boxShadow 0.18s ease' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}>Login</button>
                <button onClick={() => { setView('register'); resetForm(); }} type="button" style={{ flex: '1 1 160px', padding: '10px 12px', borderRadius: 999, border: 'none', cursor: 'pointer', fontWeight: 700, background: view === 'register' ? '#7c3aed' : '#e2e8f0', color: view === 'register' ? 'white' : '#334155', transition: 'transform 0.18s ease, boxShadow 0.18s ease' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}>Register</button>
              </div>
              {view === 'register' ? (
                <form onSubmit={register} style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
                  <h2 style={{ margin: 0, color: '#1e293b' }}>Create account</h2>
                  <div style={{ width: '100%' }}>
                    <input style={{ ...inputStyle, borderColor: errors.name ? '#ef4444' : '#cbd5e1', width: '100%' }} placeholder="Name" value={form.name} onChange={(e) => handleFieldChange('name', e.target.value)} />
                    {errors.name && <div style={errorTextStyle}>{errors.name}</div>}
                  </div>
                  <div style={{ width: '100%' }}>
                    <input style={{ ...inputStyle, borderColor: errors.email ? '#ef4444' : '#cbd5e1', width: '100%' }} placeholder="Email" value={form.email} onChange={(e) => handleFieldChange('email', e.target.value)} />
                    {errors.email && <div style={errorTextStyle}>{errors.email}</div>}
                  </div>
                  <div style={{ width: '100%' }}>
                    <input style={{ ...inputStyle, borderColor: errors.password ? '#ef4444' : '#cbd5e1', width: '100%' }} placeholder="Password" type="password" value={form.password} onChange={(e) => handleFieldChange('password', e.target.value)} />
                    {errors.password && <div style={errorTextStyle}>{errors.password}</div>}
                  </div>
                  <button type="submit" style={primaryButtonStyle('#7c3aed')} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}>Register</button>
                </form>
              ) : (
                <form onSubmit={login} style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
                  <h2 style={{ margin: 0, color: '#1e293b' }}>Welcome back</h2>
                  <div style={{ width: '100%' }}>
                    <input style={{ ...inputStyle, borderColor: errors.email ? '#ef4444' : '#cbd5e1', width: '100%' }} placeholder="Email" value={form.email} onChange={(e) => handleFieldChange('email', e.target.value)} />
                    {errors.email && <div style={errorTextStyle}>{errors.email}</div>}
                  </div>
                  <div style={{ width: '100%' }}>
                    <input style={{ ...inputStyle, borderColor: errors.password ? '#ef4444' : '#cbd5e1', width: '100%' }} placeholder="Password" type="password" value={form.password} onChange={(e) => handleFieldChange('password', e.target.value)} />
                    {errors.password && <div style={errorTextStyle}>{errors.password}</div>}
                  </div>
                  <button type="submit" style={primaryButtonStyle('#2563eb')} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}>Login</button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 24, padding: 24, boxShadow: '0 18px 45px rgba(15, 23, 42, 0.12)', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h2 style={{ margin: 0, color: '#1e293b' }}>Run a task</h2>
                <p style={{ margin: '4px 0 0', color: '#64748b' }}>Submit an operation and see the worker update the task result.</p>
              </div>
            </div>
            <form onSubmit={createTask} style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap', width: '100%' }}>
              <select value={taskForm.operation} onChange={(e) => setTaskForm({ ...taskForm, operation: e.target.value })} style={{ ...inputStyle, width: 140, minWidth: 140 }}>
                <option value="uppercase">Uppercase</option>
                <option value="lowercase">Lowercase</option>
                <option value="reverse">Reverse</option>
                <option value="wordcount">Word Count</option>
              </select>
              <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                <input value={taskForm.input} onChange={(e) => handleTaskInputChange(e.target.value)} style={{ ...inputStyle, width: '100%', borderColor: errors.taskInput ? '#ef4444' : '#cbd5e1' }} />
                {errors.taskInput && <div style={errorTextStyle}>{errors.taskInput}</div>}
              </div>
              <button type="submit" style={primaryButtonStyle('#10b981')} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}>Run Task</button>
            </form>
            <div style={{ display: 'grid', gap: 12 }}>
              {tasks.map((task) => (
                <div key={task._id} style={{ border: '1px solid #e2e8f0', borderRadius: 16, padding: 14, background: task.status === 'success' ? '#f0fdf4' : task.status === 'failed' ? '#fef2f2' : '#f8fafc', transition: 'transform 0.18s ease, box-shadow 0.18s ease', boxShadow: '0 4px 10px rgba(15,23,42,0.06)', cursor: 'default' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 20px rgba(15,23,42,0.12)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 10px rgba(15,23,42,0.06)'; }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ color: '#0f172a' }}>{task.operation}</strong>
                    <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: task.status === 'success' ? '#dcfce7' : task.status === 'failed' ? '#fee2e2' : '#e2e8f0', color: task.status === 'success' ? '#166534' : task.status === 'failed' ? '#991b1b' : '#334155' }}>{task.status}</span>
                  </div>
                  <div style={{ color: '#475569', fontSize: 14 }}>Input: {task.input}</div>
                  <div style={{ color: '#475569', fontSize: 14 }}>Result: {task.result || '—'}</div>
                  <div style={{ color: '#64748b', fontSize: 13, marginTop: 6 }}>Logs: {task.logs?.join(' | ') || '—'}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  border: '1px solid #cbd5e1',
  borderRadius: 12,
  padding: '12px 14px',
  fontSize: 15,
  outline: 'none',
  background: 'white',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease',
  display: 'block',
  width: '100%',
  minWidth: 0,
};

const errorTextStyle = {
  color: '#dc2626',
  fontSize: 12,
  marginTop: 6,
  fontWeight: 600,
};

const primaryButtonStyle = (color) => ({
  border: 'none',
  borderRadius: 12,
  padding: '12px 16px',
  cursor: 'pointer',
  fontWeight: 700,
  color: 'white',
  background: color,
  boxShadow: `0 8px 20px ${color}33`,
  transition: 'transform 0.18s ease, box-shadow 0.18s ease',
});

export default App;
