import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

/**
 * 토스트 알림: 화면 아래쪽에 잠깐 떴다가 사라지는 짧은 알림 (담기·빼기·내 목록 추가·삭제 결과).
 * 사용: const toast = useToast(); toast.success('담았어요'); toast.info('뺐어요', { action: { label: '되돌리기', onClick } });
 * 라이브러리 없이 Context로 만들었다. 어느 화면에서든 useToast()로 부를 수 있다.
 */
const ToastContext = createContext(null);

const DURATION = 2500;           // 보통 2.5초 뒤 사라짐
const DURATION_WITH_ACTION = 4000; // 되돌리기 버튼이 있으면 누를 시간을 더 준다
const MAX_TOASTS = 3;
const LEAVE_MS = 150; // 사라지는 효과 길이 (theme.css의 toast-out과 같게)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const close = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((type, text, options = {}) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, type, text, action: options.action }].slice(-MAX_TOASTS));
    return id;
  }, []);

  const api = useRef({
    success: (text, options) => show('success', text, options),
    info: (text, options) => show('info', text, options),
    error: (text, options) => show('error', text, options),
  }).current;

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts">
        {toasts.map((t) => <ToastItem key={t.id} toast={t} onClose={close} />)}
      </div>
    </ToastContext.Provider>
  );
}

/** onClose(id)는 Provider의 같은 함수라 바뀌지 않는다 → 다른 토스트가 떠도 이 토스트의 타이머는 다시 시작되지 않음 */
function ToastItem({ toast, onClose }) {
  // 바로 지우지 않고 사라지는 효과(.leaving)를 보여 준 뒤 목록에서 뺀다
  const [leaving, setLeaving] = useState(false);
  const dismiss = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    const timer = setTimeout(dismiss, toast.action ? DURATION_WITH_ACTION : DURATION);
    return () => clearTimeout(timer);
  }, [toast.action, dismiss]);

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => onClose(toast.id), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving, toast.id, onClose]);

  const icon = { success: '✓', info: 'ℹ', error: '!' }[toast.type];
  return (
    // 스크린리더가 읽어 주도록: 오류는 바로(alert), 나머지는 하던 말을 끝낸 뒤(status)
    <div className={`toast ${toast.type}${leaving ? ' leaving' : ''}`} role={toast.type === 'error' ? 'alert' : 'status'}>
      <span className="toast-icon" aria-hidden="true">{icon}</span>
      <span className="toast-text">{toast.text}</span>
      {toast.action && (
        <button type="button" className="toast-action" onClick={() => { toast.action.onClick(); dismiss(); }} disabled={leaving}>
          {toast.action.label}
        </button>
      )}
      <button type="button" className="toast-close" aria-label="알림 닫기" onClick={dismiss}>✕</button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast는 ToastProvider 안에서만 쓸 수 있어요.');
  return ctx;
}

/** 토스트에 넣기 좋게 긴 품목 이름을 줄인다 */
export function shortName(name, max = 18) {
  return name.length > max ? `${name.slice(0, max)}…` : name;
}
