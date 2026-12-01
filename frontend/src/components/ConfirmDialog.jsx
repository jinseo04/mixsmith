import { useEffect, useRef, useState } from 'react';

const CLOSE_MS = 140; // 닫히는 효과 길이 (theme.css의 dialog-out과 같게)

/**
 * 확인 모달 (라이브러리 없이 브라우저 기본 <dialog> 사용).
 * showModal()로 열면 브라우저가 뒤 화면을 막고(클릭·Tab 이동 불가) 어두운 배경을 깔아 준다.
 * 닫는 방법: 취소 버튼, Esc, 바깥(어두운 부분) 클릭. 실수로 지우지 않게 처음 커서는 '취소'에 둔다.
 */
export default function ConfirmDialog({ open, title, message, confirmLabel = '확인', busy = false, onConfirm, onCancel }) {
  const ref = useRef(null);
  const [closing, setClosing] = useState(false);
  // 닫히는 동안에도 문구가 비지 않게 마지막으로 열렸을 때의 내용을 기억해 둔다
  const last = useRef({ title, message, confirmLabel });
  if (open) last.current = { title, message, confirmLabel };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (open) {
      // 닫히는 도중에 다시 열면(타이머는 위 정리 함수가 취소) 닫힘 표시만 지운다
      setClosing(false);
      if (!dialog.open) dialog.showModal();
    }
    if (!open && dialog.open) {
      setClosing(true); // 닫히는 효과를 보여 준 뒤 실제로 닫는다
      const timer = setTimeout(() => { dialog.close(); setClosing(false); }, CLOSE_MS);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [open]);

  const cancel = () => { if (!busy) onCancel(); };

  return (
    <dialog
      ref={ref}
      className={`confirm-dialog${closing ? ' closing' : ''}`}
      aria-labelledby="confirm-dialog-title"
      // Esc: 브라우저가 바로 닫지 않게 막고 부모 상태(open)로만 닫는다
      onCancel={(e) => { e.preventDefault(); cancel(); }}
      // 바깥 클릭: 대화상자 자체(배경 영역)를 눌렀을 때만
      onClick={(e) => { if (e.target === ref.current) cancel(); }}
    >
      {(open || closing) && (
        <div className="confirm-dialog-body">
          <h3 id="confirm-dialog-title">{last.current.title}</h3>
          {last.current.message && <p>{last.current.message}</p>}
          <div className="confirm-dialog-actions">
            <button type="button" className="outline" autoFocus disabled={busy || closing} onClick={cancel}>취소</button>
            <button type="button" className="danger-btn" disabled={busy || closing} onClick={onConfirm}>
              {busy ? '삭제 중…' : last.current.confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
