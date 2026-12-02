import { useEffect, useRef, useState } from 'react';
import AskPanel from './AskPanel.jsx';

const CLOSE_MS = 140; // 닫히는 효과 길이 (theme.css의 dialog-out과 같게)

/**
 * 다른 화면 위에 띄우는 '조합 확인' 창. 메인의 확인 영역(AskPanel)을 그대로 넣어서,
 * 화면을 옮기지 않고 그 자리에서 품목을 담고 확인한다. 열고 닫는 방식은 ConfirmDialog와 같다
 * (브라우저 기본 <dialog>, 닫기: ✕ 버튼, Esc, 어두운 바깥 클릭).
 */
export default function AskDialog({ open, onClose }) {
  const ref = useRef(null);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (open) {
      setClosing(false);
      if (!dialog.open) dialog.showModal();
    }
    if (!open && dialog.open) {
      setClosing(true);
      const timer = setTimeout(() => { dialog.close(); setClosing(false); }, CLOSE_MS);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`ask-dialog${closing ? ' closing' : ''}`}
      aria-label="조합 확인"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {(open || closing) && (
        <div className="ask-dialog-body">
          <button type="button" className="ask-dialog-x" aria-label="조합 확인 창 닫기" onClick={onClose}>✕</button>
          <AskPanel />
        </div>
      )}
    </dialog>
  );
}
