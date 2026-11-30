/**
 * 입력 칸 공통 컴포넌트 (회원가입·로그인).
 * 상태: 기본 → 포커스(파랑) → 오류(빨강) / 통과(초록), 제출 중에는 비활성. 스타일은 styles.css의 .field
 * - error: 칸 아래에 빨간 문구로 표시 (스크린리더에도 읽히게 role="alert")
 * - hint: 오류가 없을 때 보여 줄 도움말
 * - invalid: 문구 없이 빨간 테두리만 (로그인 실패처럼 문구를 다른 칸에 하나만 보여 줄 때)
 */
export default function Field({ id, label, hint, error, invalid, valid, inputRef, ...inputProps }) {
  const isInvalid = !!error || !!invalid;
  const state = isInvalid ? 'invalid' : valid ? 'valid' : '';
  const msgId = `${id}-msg`;
  return (
    <div className={`field ${state}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} ref={inputRef} aria-invalid={isInvalid} aria-describedby={msgId} {...inputProps} />
      <p id={msgId} className={error ? 'field-msg error' : 'field-msg'} role={error ? 'alert' : undefined}>
        {error || hint || ' '}
      </p>
    </div>
  );
}
