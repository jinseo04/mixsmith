import { useEffect, useRef } from 'react';

/**
 * 확인 모달 (라이브러리 없이 브라우저 기본 <dialog> 사용).
 * showModal()로 열면 브라우저가 뒤 화면을 막고(클릭·Tab 이동 불가) 어두운 배경을 깔아 준다.
 * 닫는 방법: 취소 버튼, Esc, 바깥(어두운 부분) 클릭. 실수로 지우지 않게 처음 커서는 '취소'에 둔다.
 */
export default function ConfirmDialog({ open, title, message, confirmLabel = '확인', busy = false, onConfirm, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const cancel = () => { if (!busy) onCancel(); };

  return (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      // Esc: 브라우저가 바로 닫지 않게 막고 부모 상태(open)로만 닫는다
      onCancel={(e) => { e.preventDefault(); cancel(); }}
      // 바깥 클릭: 대화상자 자체(배경 영역)를 눌렀을 때만
      onClick={(e) => { if (e.target === ref.current) cancel(); }}
    >
      {open && (
        <div className="confirm-dialog-body">
          <h3 id="confirm-dialog-title">{title}</h3>
          {message && <p>{message}</p>}
          <div className="confirm-dialog-actions">
            <button type="button" className="outline" autoFocus disabled={busy} onClick={cancel}>취소</button>
            <button type="button" className="danger-btn" disabled={busy} onClick={onConfirm}>
              {busy ? '삭제 중…' : confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
